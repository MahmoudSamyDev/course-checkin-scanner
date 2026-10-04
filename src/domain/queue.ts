import type { Verdict } from "./verdict";

/**
 * The offline queue's rules (SCN-QUE-01…06). Pure and tested. An entry is exactly the
 * `/checkin/sync` request item and holds **no student data**; what happened to it is only ever
 * learned from the server, and a queued scan is never described as an admission (SCN-QUE-02).
 */
export interface QueuedScan {
  clientScanId: string;
  payload: string;
  meetingId: string;
  /** ISO, server-corrected at the moment of the scan. */
  scannedAt: string;
}

export const QUEUE_CAP = 200; // SCN-QUE-01
export const BATCH_SIZE = 25; // SCN-QUE-03
export const MAX_AGE_MS = 24 * 60 * 60 * 1000; // SCN-QUE-06

/** Append, oldest-first order kept, capped. Returns `null` when full (the scan is then refused). */
export function enqueue(entries: readonly QueuedScan[], entry: QueuedScan): QueuedScan[] | null {
  if (entries.some((e) => e.clientScanId === entry.clientScanId)) return [...entries];
  if (entries.length >= QUEUE_CAP) return null;
  return [...entries, entry];
}

/** Entries older than 24 h are dropped on flush and reported as expired. */
export function splitExpired(
  entries: readonly QueuedScan[],
  now: number,
): { fresh: QueuedScan[]; expired: QueuedScan[] } {
  const fresh: QueuedScan[] = [];
  const expired: QueuedScan[] = [];
  for (const e of entries) (now - Date.parse(e.scannedAt) > MAX_AGE_MS ? expired : fresh).push(e);
  return { fresh, expired };
}

export function toBatches<T>(items: readonly T[], size = BATCH_SIZE): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/** Exponential backoff: 2 s, 4 s, 8 s … capped at 60 s. */
export function backoffMs(attempt: number): number {
  return Math.min(60_000, 2000 * 2 ** Math.max(0, attempt));
}

/** One line of the sync report. Holds a name, so it lives in memory only — never persisted. */
export interface ReportLine {
  clientScanId: string;
  kind: "ADMITTED" | "ALREADY" | "REJECTED" | "EXPIRED" | "FAILED";
  verdict: Verdict | null;
}

export type SyncResultItem =
  | { clientScanId: string | null; verdict: Verdict }
  | { clientScanId: string | null; error: unknown };

/**
 * Fold a server answer into the queue. An entry is removed **only when the server acknowledged
 * it** with a verdict or a definitive per-entry refusal (SCN-QUE-05). Anything the server did not
 * answer for stays queued.
 */
export function applyResults(
  entries: readonly QueuedScan[],
  results: readonly SyncResultItem[],
): { remaining: QueuedScan[]; lines: ReportLine[] } {
  const answered = new Map(
    results.filter((r) => r.clientScanId).map((r) => [r.clientScanId as string, r]),
  );
  const lines: ReportLine[] = [];
  const remaining: QueuedScan[] = [];

  for (const e of entries) {
    const r = answered.get(e.clientScanId);
    if (!r) {
      remaining.push(e);
    } else if ("verdict" in r) {
      lines.push({ clientScanId: e.clientScanId, kind: r.verdict.kind, verdict: r.verdict });
    } else {
      lines.push({ clientScanId: e.clientScanId, kind: "FAILED", verdict: null });
    }
  }
  return { remaining, lines };
}
