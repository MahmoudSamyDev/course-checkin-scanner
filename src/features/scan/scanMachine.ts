import { isTicketPayloadShape } from "@/domain/verdict";
import { t } from "@/i18n";
import type { VerdictView } from "./verdictCopy";

/**
 * The scan flow as a pure state machine (SCN-SCAN-03…06, SBR-07). No React, no camera, no clock:
 * time and ids are passed in, so every rule below is a plain test. The camera fires
 * `onBarcodeScanned` many times a second for the same code — this is what keeps that from
 * becoming ten requests, a double admission, or a card that flickers.
 */

export const REPEAT_WINDOW_MS = 3000; // SCN-SCAN-04
export const ADMIT_DISMISS_MS = 2500; // SCN-SCAN-07

export type ScanState =
  | { phase: "idle"; lastRead: Read | null }
  | { phase: "submitting"; payload: string; clientScanId: string; lastRead: Read }
  | {
      phase: "verdict";
      payload: string;
      view: VerdictView;
      /** An admission closes itself; every other card waits for the assistant. */
      autoDismissAt: number | null;
      lastRead: Read;
    }
  | { phase: "unreachable"; payload: string; clientScanId: string; lastRead: Read };

interface Read {
  payload: string;
  at: number;
}

export type ScanEffect =
  | { type: "submit"; payload: string; clientScanId: string }
  | { type: "queue"; payload: string; clientScanId: string }
  | null;

export const initialScanState: ScanState = { phase: "idle", lastRead: null };

/**
 * `ignored`: the read changed nothing the assistant can see (a repeat frame, or a different code
 * while a card is open). The caller must not re-render, buzz or announce for it — the camera
 * fires many frames a second for a code held in view.
 */
export interface ReadResult {
  state: ScanState;
  effect: ScanEffect;
  ignored: boolean;
}

export type ScanOutcome = { kind: "verdict"; view: VerdictView } | { kind: "unreachable" };

const malformed = (): VerdictView => ({
  outcome: "refused",
  reason: t("reason.MALFORMED"),
});

/** A frame decoded a QR code. Returns the next state and, if a request must be sent, the effect. */
export function onRead(
  state: ScanState,
  payload: string,
  now: number,
  newId: () => string,
  /** No connection: a shape-valid scan is queued, never verified (SCN-SCAN-14, S9). */
  offline = false,
  /** Replaceable only by the dev "accept any QR" mode. */
  isShapeValid: (payload: string) => boolean = isTicketPayloadShape,
): ReadResult {
  const ignored = (lastRead?: Read): ReadResult => ({
    state: lastRead ? { ...state, lastRead } : state,
    effect: null,
    ignored: true,
  });

  // The same code still in front of the camera: ignore, and keep the quiet period sliding so a
  // code held in view never re-fires 3 s after the card closed.
  if (state.lastRead?.payload === payload && now - state.lastRead.at < REPEAT_WINDOW_MS) {
    return ignored({ payload, at: now });
  }

  // A request is in flight, or a card for a *different* code is still on screen: that one wins.
  if (state.phase !== "idle") return ignored();

  const lastRead = { payload, at: now };

  // SCN-SCAN-05: anything that is not a ticket is refused on the device — no network call.
  if (!isShapeValid(payload)) {
    return {
      state: { phase: "verdict", payload, view: malformed(), autoDismissAt: null, lastRead },
      effect: null,
      ignored: false,
    };
  }

  const clientScanId = newId(); // once per accepted read; reused by every retry (SBR-07)

  if (offline) {
    // SCN-QUE-02: "Queued — not verified". Never styled or worded as an admission.
    const view: VerdictView = { outcome: "queued", reason: t("queue.card") };
    return {
      state: {
        phase: "verdict",
        payload,
        view,
        autoDismissAt: now + ADMIT_DISMISS_MS,
        lastRead,
      },
      effect: { type: "queue", payload, clientScanId },
      ignored: false,
    };
  }
  return {
    state: { phase: "submitting", payload, clientScanId, lastRead },
    effect: { type: "submit", payload, clientScanId },
    ignored: false,
  };
}

/** The server answered (or could not be reached) for `clientScanId`. Stale answers are dropped. */
export function onResult(
  state: ScanState,
  clientScanId: string,
  outcome: ScanOutcome,
  now: number,
): ScanState {
  if (state.phase !== "submitting" || state.clientScanId !== clientScanId) return state;

  if (outcome.kind === "unreachable") {
    return {
      phase: "unreachable",
      payload: state.payload,
      clientScanId,
      lastRead: { payload: state.payload, at: now },
    };
  }
  return {
    phase: "verdict",
    payload: state.payload,
    view: outcome.view,
    autoDismissAt: outcome.view.outcome === "admitted" ? now + ADMIT_DISMISS_MS : null,
    lastRead: { payload: state.payload, at: now },
  };
}

/** Retry after "couldn't reach the server": the SAME clientScanId, so it cannot double-record. */
export function onRetry(state: ScanState): { state: ScanState; effect: ScanEffect } {
  if (state.phase !== "unreachable") return { state, effect: null };
  return {
    state: {
      phase: "submitting",
      payload: state.payload,
      clientScanId: state.clientScanId,
      lastRead: state.lastRead,
    },
    effect: { type: "submit", payload: state.payload, clientScanId: state.clientScanId },
  };
}

/** The assistant closed the card (or the scan window closed under it). */
export function onDismiss(state: ScanState): ScanState {
  if (state.phase === "idle") return state;
  return { phase: "idle", lastRead: state.lastRead };
}

/** Time passed: an admission card closes itself after 2.5 s. */
export function onTick(state: ScanState, now: number): ScanState {
  if (state.phase === "verdict" && state.autoDismissAt !== null && now >= state.autoDismissAt) {
    return onDismiss(state);
  }
  return state;
}
