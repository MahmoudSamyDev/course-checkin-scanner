import {
  BATCH_SIZE,
  MAX_AGE_MS,
  QUEUE_CAP,
  applyResults,
  backoffMs,
  enqueue,
  splitExpired,
  toBatches,
} from "./queue";
import type { QueuedScan } from "./queue";
import type { Verdict } from "./verdict";

const q = (id: string, at = "2026-10-24T07:00:00.000Z"): QueuedScan => ({
  clientScanId: id,
  payload: `TKT1.x.${id}`,
  meetingId: "m1",
  scannedAt: at,
});
const v = (kind: Verdict["kind"]): Verdict => ({ kind, code: "VALID" }) as Verdict;

describe("enqueue (SCN-QUE-01)", () => {
  it("appends oldest-first", () => {
    expect(enqueue([q("a")], q("b"))!.map((e) => e.clientScanId)).toEqual(["a", "b"]);
  });
  it("is idempotent by clientScanId", () => {
    expect(enqueue([q("a")], q("a"))).toHaveLength(1);
  });
  it("caps at 200 and then refuses", () => {
    const full = Array.from({ length: QUEUE_CAP }, (_, i) => q(`s${i}`));
    expect(enqueue(full, q("one-more"))).toBeNull();
    expect(enqueue(full.slice(1), q("one-more"))).toHaveLength(QUEUE_CAP);
  });
  it("an entry carries only the four sync fields — no student data", () => {
    expect(Object.keys(q("a")).sort()).toEqual([
      "clientScanId",
      "meetingId",
      "payload",
      "scannedAt",
    ]);
  });
});

describe("splitExpired (SCN-QUE-06)", () => {
  const now = Date.parse("2026-10-25T08:00:00Z");
  it("drops entries older than 24 h and keeps the rest", () => {
    const old = q("old", new Date(now - MAX_AGE_MS - 1).toISOString());
    const edge = q("edge", new Date(now - MAX_AGE_MS).toISOString());
    const { fresh, expired } = splitExpired(
      [old, edge, q("new", new Date(now - 1000).toISOString())],
      now,
    );
    expect(expired.map((e) => e.clientScanId)).toEqual(["old"]);
    expect(fresh.map((e) => e.clientScanId)).toEqual(["edge", "new"]);
  });
});

describe("toBatches (SCN-QUE-03)", () => {
  it("batches of 25, in order", () => {
    const items = Array.from({ length: 60 }, (_, i) => i);
    const b = toBatches(items);
    expect(b.map((x) => x.length)).toEqual([25, 25, 10]);
    expect(b.flat()).toEqual(items);
    expect(BATCH_SIZE).toBe(25);
  });
  it("empty stays empty", () => expect(toBatches([])).toEqual([]));
});

describe("backoffMs", () => {
  it.each([
    [0, 2000],
    [1, 4000],
    [2, 8000],
    [4, 32000],
    [5, 60000],
    [20, 60000],
    [-1, 2000],
  ])("attempt %i → %i", (n, ms) => {
    expect(backoffMs(n)).toBe(ms);
  });
});

describe("applyResults — removed ONLY when the server acknowledged (SCN-QUE-05)", () => {
  it("acknowledged entries leave; unanswered ones stay", () => {
    const { remaining, lines } = applyResults(
      [q("a"), q("b"), q("c")],
      [
        { clientScanId: "a", verdict: v("ADMITTED") },
        { clientScanId: "c", verdict: v("REJECTED") },
      ],
    );
    expect(remaining.map((e) => e.clientScanId)).toEqual(["b"]);
    expect(lines.map((l) => [l.clientScanId, l.kind])).toEqual([
      ["a", "ADMITTED"],
      ["c", "REJECTED"],
    ]);
  });

  it("nothing answered (a network failure) keeps everything", () => {
    const { remaining, lines } = applyResults([q("a"), q("b")], []);
    expect(remaining).toHaveLength(2);
    expect(lines).toEqual([]);
  });

  it("a per-entry error is reported and the entry leaves (it will never succeed)", () => {
    const { remaining, lines } = applyResults(
      [q("a")],
      [{ clientScanId: "a", error: { code: "VALIDATION_FAILED" } }],
    );
    expect(remaining).toEqual([]);
    expect(lines[0].kind).toBe("FAILED");
  });

  it("an unknown clientScanId in the answer is ignored", () => {
    const { remaining } = applyResults([q("a")], [{ clientScanId: "zzz", verdict: v("ADMITTED") }]);
    expect(remaining).toHaveLength(1);
  });
});
