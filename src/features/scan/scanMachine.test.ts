import { ar } from "@/i18n/messages/ar";
import {
  ADMIT_DISMISS_MS,
  REPEAT_WINDOW_MS,
  initialScanState,
  onDismiss,
  onRead,
  onResult,
  onRetry,
  onTick,
} from "./scanMachine";
import type { ScanState } from "./scanMachine";
import type { VerdictView } from "./verdictCopy";

const ID = "3f6c1a2e-7b4d-4c8a-9e21-0a5b6c7d8e9f";
const SIG = "k9PzQ2mNvB7xYtR4sWcJdLhF1uAeGo8Ti3pXyZq";
const A = `TKT1.${ID}.${SIG}`;
const B = `TKT1.${ID.replace("3f6c", "4f6c")}.${SIG}`;

let n = 0;
const newId = () => `scan-${(n += 1)}`;
const admitted: VerdictView = { outcome: "admitted", name: "س" };
const refused: VerdictView = { outcome: "refused", reason: "x" };

beforeEach(() => (n = 0));

const read = (s: ScanState, p: string, at: number) => onRead(s, p, at, newId);

describe("onRead — the shape check comes first (SCN-SCAN-05)", () => {
  it.each(["https://example.com", "", "hello", `TKT2.${ID}.${SIG}`])(
    "%j is refused on the device, with no request",
    (payload) => {
      const { state, effect } = read(initialScanState, payload, 0);
      expect(effect).toBeNull();
      expect(state).toMatchObject({
        phase: "verdict",
        view: { outcome: "refused", reason: ar["reason.MALFORMED"] },
      });
    },
  );

  it("a malformed card does not close by itself", () => {
    const { state } = read(initialScanState, "hello", 0);
    expect(onTick(state, 60_000)).toBe(state);
  });
});

describe("onRead — an accepted read", () => {
  it("submits once, with a fresh clientScanId", () => {
    const { state, effect } = read(initialScanState, A, 1000);
    expect(effect).toEqual({ type: "submit", payload: A, clientScanId: "scan-1" });
    expect(state).toMatchObject({ phase: "submitting", clientScanId: "scan-1" });
  });

  it("ignores every further read while the request is in flight (camera fires per frame)", () => {
    let s = read(initialScanState, A, 0).state;
    for (let t = 30; t < 600; t += 30) {
      const r = read(s, A, t);
      expect(r.effect).toBeNull();
      s = r.state;
    }
    expect(n).toBe(1); // exactly one id was ever generated
  });

  it("a DIFFERENT code during the request is ignored too — the first answer must land first", () => {
    const s = read(initialScanState, A, 0).state;
    const r = read(s, B, 100);
    expect(r.effect).toBeNull();
    expect(r.state).toMatchObject({ phase: "submitting", payload: A });
  });
});

describe("onResult", () => {
  const submitting = () => read(initialScanState, A, 0).state;

  it("an admission shows the card and schedules its own dismissal at +2.5 s", () => {
    const s = onResult(submitting(), "scan-1", { kind: "verdict", view: admitted }, 400);
    expect(s).toMatchObject({ phase: "verdict", autoDismissAt: 400 + ADMIT_DISMISS_MS });
  });

  it.each([
    ["refused", refused],
    ["already", { outcome: "already" } as VerdictView],
  ])("%s waits for the assistant (never auto-dismisses)", (_n, view) => {
    const s = onResult(submitting(), "scan-1", { kind: "verdict", view }, 400);
    expect(s).toMatchObject({ phase: "verdict", autoDismissAt: null });
    expect(onTick(s, 10_000_000)).toBe(s);
  });

  it("an answer for an OLD scan is dropped (a slow reply must not overwrite a newer card)", () => {
    const s = submitting();
    expect(onResult(s, "scan-0", { kind: "verdict", view: admitted }, 10)).toBe(s);
  });

  it("an answer when nothing is in flight is dropped", () => {
    expect(onResult(initialScanState, "scan-1", { kind: "verdict", view: admitted }, 10)).toBe(
      initialScanState,
    );
  });

  it("an unreachable server keeps the id for the retry", () => {
    const s = onResult(submitting(), "scan-1", { kind: "unreachable" }, 4000);
    expect(s).toMatchObject({ phase: "unreachable", clientScanId: "scan-1", payload: A });
  });
});

describe("onRetry — SBR-07: one user action, one record", () => {
  it("re-sends with the SAME clientScanId", () => {
    const s = onResult(read(initialScanState, A, 0).state, "scan-1", { kind: "unreachable" }, 4000);
    const r = onRetry(s);
    expect(r.effect).toEqual({ type: "submit", payload: A, clientScanId: "scan-1" });
    expect(r.state).toMatchObject({ phase: "submitting", clientScanId: "scan-1" });
    expect(n).toBe(1);
  });

  it("is a no-op outside the unreachable card", () => {
    expect(onRetry(initialScanState)).toEqual({ state: initialScanState, effect: null });
  });

  it("after a retry succeeds, a later scan of the same code is a NEW action with a new id", () => {
    let s = onResult(read(initialScanState, A, 0).state, "scan-1", { kind: "unreachable" }, 4000);
    s = onRetry(s).state;
    s = onResult(s, "scan-1", { kind: "verdict", view: admitted }, 4500);
    s = onDismiss(s);
    const later = read(s, A, 4500 + REPEAT_WINDOW_MS + 1);
    expect(later.effect).toMatchObject({ clientScanId: "scan-2" });
  });
});

describe("repeat suppression (SCN-SCAN-04)", () => {
  const idleAfterAdmit = () => {
    let s = onResult(
      read(initialScanState, A, 0).state,
      "scan-1",
      { kind: "verdict", view: admitted },
      500,
    );
    s = onTick(s, 500 + ADMIT_DISMISS_MS); // card closed at 3000
    expect(s.phase).toBe("idle");
    return s;
  };

  it("the same code is ignored for 3 s after it was last seen", () => {
    const s = idleAfterAdmit();
    expect(read(s, A, 500 + REPEAT_WINDOW_MS - 1).effect).toBeNull();
  });

  it("…and is read again once it has been out of view for 3 s", () => {
    const s = idleAfterAdmit();
    expect(read(s, A, 500 + REPEAT_WINDOW_MS).effect).not.toBeNull();
  });

  it("a code held in front of the camera never re-fires: the quiet period slides", () => {
    let s = idleAfterAdmit();
    for (let t = 3000; t < 12_000; t += 200) {
      const r = read(s, A, t);
      expect(r.effect).toBeNull();
      s = r.state;
    }
    // …until it leaves for 3 s
    expect(read(s, A, 12_000 + REPEAT_WINDOW_MS).effect).not.toBeNull();
  });

  it("a different code is read immediately once the card is gone", () => {
    const s = idleAfterAdmit();
    expect(read(s, B, 3100).effect).toMatchObject({ payload: B });
  });

  it("a different code is ignored while a card for another code is still open", () => {
    const s = onResult(
      read(initialScanState, A, 0).state,
      "scan-1",
      { kind: "verdict", view: refused },
      300,
    );
    const r = read(s, B, 400);
    expect(r.effect).toBeNull();
    expect(r.state).toMatchObject({ phase: "verdict", payload: A });
  });

  it("the same code while its own card is open is ignored (no flicker)", () => {
    const s = onResult(
      read(initialScanState, A, 0).state,
      "scan-1",
      { kind: "verdict", view: refused },
      300,
    );
    expect(read(s, A, 1000).effect).toBeNull();
  });

  it("dismissing a refusal does not allow an instant re-read of the same code", () => {
    let s = onResult(
      read(initialScanState, A, 0).state,
      "scan-1",
      { kind: "verdict", view: refused },
      300,
    );
    s = onDismiss(s);
    expect(read(s, A, 900).effect).toBeNull();
  });
});

describe("onDismiss / onTick", () => {
  it("auto-dismiss is exactly at 2.5 s, not before", () => {
    const s = onResult(
      read(initialScanState, A, 0).state,
      "scan-1",
      { kind: "verdict", view: admitted },
      100,
    );
    expect(onTick(s, 100 + ADMIT_DISMISS_MS - 1).phase).toBe("verdict");
    expect(onTick(s, 100 + ADMIT_DISMISS_MS).phase).toBe("idle");
  });

  it("dismissing while a request is in flight is not possible (nothing to dismiss)", () => {
    const s = read(initialScanState, A, 0).state;
    expect(onDismiss(s).phase).toBe("idle"); // the window closing under a request resets the flow
  });
});
