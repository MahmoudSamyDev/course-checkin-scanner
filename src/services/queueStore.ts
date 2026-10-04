import AsyncStorage from "@react-native-async-storage/async-storage";
import type { QueuedScan } from "@/domain/queue";

/**
 * The offline queue on disk (SRS §6.4): `{ clientScanId, payload, meetingId, scannedAt }` per
 * entry and **nothing else** — no name, no phone, no verdict. The payload is the signed ticket
 * code, which the server alone can resolve. Cleared on sign-out.
 */
export const QUEUE_KEY = "scanner.queue";

const isEntry = (e: unknown): e is QueuedScan => {
  const o = e as Record<string, unknown>;
  return (
    !!o &&
    typeof o.clientScanId === "string" &&
    typeof o.payload === "string" &&
    typeof o.meetingId === "string" &&
    typeof o.scannedAt === "string"
  );
};

export async function loadQueue(): Promise<QueuedScan[]> {
  try {
    const raw = await AsyncStorage.getItem(QUEUE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    // Re-pick the four fields: a corrupt or tampered file can never smuggle anything else in.
    return Array.isArray(parsed)
      ? parsed.filter(isEntry).map((e) => ({
          clientScanId: e.clientScanId,
          payload: e.payload,
          meetingId: e.meetingId,
          scannedAt: e.scannedAt,
        }))
      : [];
  } catch {
    return [];
  }
}

export async function saveQueue(entries: readonly QueuedScan[]): Promise<void> {
  try {
    if (entries.length === 0) await AsyncStorage.removeItem(QUEUE_KEY);
    else await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(entries));
  } catch {
    // Storage full or unavailable: the in-memory queue still works for this session.
  }
}
