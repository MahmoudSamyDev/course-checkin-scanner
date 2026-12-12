import { useCallback, useEffect, useRef, useState } from "react";
import { useConfirmCheckInMutation } from "@/features/checkin/api";
import { getApiError } from "@/services/apiError";
import { getDeviceId } from "@/services/device";
import { now } from "@/services/serverClock";
import { newUuid } from "@/services/uuid";
import { QUEUE_CAP } from "@/domain/queue";
import { scanQueued, selectQueue } from "@/store/slices/queue";
import { scanRecorded } from "@/store/slices/recent";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { t } from "@/i18n";
import { acceptAnyQr } from "./devAcceptAny";
import type { VerdictOutcome } from "@/components/scan/VerdictCard";
import { selectSettings } from "@/store/slices/settings";
import { verdictHaptic } from "./haptics";
import { preloadVerdictSounds, verdictSound } from "./sound";
import { initialScanState, onDismiss, onRead, onResult, onRetry, onTick } from "./scanMachine";
import type { ScanEffect, ScanState } from "./scanMachine";
import { describeVerdict } from "./verdictCopy";

/**
 * Connects the pure scan machine to the network, haptics and the recent-scans list.
 * `meetingId` is the explicit door every scan is recorded against (SBR-04). Pass `active=false`
 * when the camera is not live: any open card is cleared and reads are ignored.
 */
export function useScanner(meetingId: string | null, active: boolean, offline = false) {
  const dispatch = useAppDispatch();
  const queued = useAppSelector(selectQueue).length;
  const [confirm] = useConfirmCheckInMutation();
  const settings = useAppSelector(selectSettings);
  // Read at the moment of the verdict, without re-creating the callbacks on every toggle.
  const settingsRef = useRef(settings);
  useEffect(() => {
    settingsRef.current = settings; // not during render: the React Compiler is on (app.json)
  }, [settings]);

  /** Haptic and tone for one verdict, each only if its setting is on (SCN-SCAN-09, SCN-PRO-07). */
  const feedback = useCallback((outcome: VerdictOutcome) => {
    if (settingsRef.current.haptics) void verdictHaptic(outcome);
    if (settingsRef.current.sound) void verdictSound(outcome);
  }, []);

  useEffect(() => {
    if (active && settings.sound) preloadVerdictSounds();
  }, [active, settings.sound]);
  const [state, setState] = useState<ScanState>(initialScanState);
  const ref = useRef<ScanState>(initialScanState);
  // clientScanId -> the meeting it was first sent to: a retry must never move to another door.
  const doors = useRef(new Map<string, string>());

  const apply = useCallback((next: ScanState) => {
    ref.current = next;
    setState(next);
  }, []);

  const submit = useCallback(
    async (effect: Extract<NonNullable<ScanEffect>, { type: "submit" }>) => {
      const door = doors.current.get(effect.clientScanId) ?? meetingId;
      if (!door) {
        apply(onDismiss(ref.current));
        return;
      }
      doors.current.set(effect.clientScanId, door);
      try {
        const verdict = await confirm({
          payload: effect.payload,
          meetingId: door,
          clientScanId: effect.clientScanId,
          deviceId: await getDeviceId(),
        }).unwrap();
        const view = describeVerdict(verdict);
        feedback(view.outcome);
        dispatch(
          scanRecorded({
            id: effect.clientScanId,
            at: now(),
            name: view.name ?? null,
            reference: verdict.student?.reference ?? null,
            outcome: view.outcome,
          }),
        );
        apply(onResult(ref.current, effect.clientScanId, { kind: "verdict", view }, now()));
      } catch (error) {
        const e = getApiError(error);
        // A dead session (403) is ended by the API client, which signs the app out: nothing to show.
        if (e.status === 403 && (e.code === "ASSISTANT_INACTIVE" || e.code === "DEVICE_REVOKED")) {
          apply(onDismiss(ref.current));
          return;
        }
        // Network, timeout or a server fault: the student is NOT checked in (SNFR-REL-01).
        feedback("unreachable");
        apply(onResult(ref.current, effect.clientScanId, { kind: "unreachable" }, now()));
      }
    },
    [apply, confirm, dispatch, feedback, meetingId],
  );

  const onScan = useCallback(
    (payload: string) => {
      if (!active || !meetingId) return;
      const r = onRead(
        ref.current,
        payload,
        now(),
        newUuid,
        offline,
        acceptAnyQr() ? () => true : undefined,
      );
      if (r.ignored) {
        // A repeat frame: slide the quiet period in the ref only. No re-render, no haptic — a
        // code held in view fires many frames a second.
        ref.current = r.state;
        return;
      }
      if (offline && r.effect?.type === "queue" && queued >= QUEUE_CAP) {
        // Full: say so plainly instead of pretending the scan was saved.
        apply({
          phase: "verdict",
          payload,
          view: { outcome: "refused", reason: t("queue.full") },
          autoDismissAt: null,
          lastRead: { payload, at: now() },
        });
        feedback("refused");
        return;
      }
      apply(r.state);
      if (r.effect?.type === "queue") {
        dispatch(
          scanQueued({
            clientScanId: r.effect.clientScanId,
            payload,
            meetingId,
            scannedAt: new Date(now()).toISOString(),
          }),
        );
        dispatch(
          scanRecorded({
            id: r.effect.clientScanId,
            at: now(),
            name: null,
            reference: null,
            outcome: "queued",
          }),
        );
        feedback("queued");
        return;
      }
      if (r.state.phase === "verdict" && r.effect === null) {
        feedback(r.state.view.outcome); // the on-device refusal, once
      }
      if (r.effect?.type === "submit") void submit(r.effect);
    },
    [active, apply, dispatch, feedback, meetingId, offline, queued, submit],
  );

  const retry = useCallback(() => {
    const r = onRetry(ref.current);
    apply(r.state);
    if (r.effect?.type === "submit") void submit(r.effect);
  }, [apply, submit]);

  const dismiss = useCallback(() => apply(onDismiss(ref.current)), [apply]);

  // An admission closes itself 2.5 s after it appeared.
  useEffect(() => {
    if (state.phase !== "verdict" || state.autoDismissAt === null) return;
    const id = setTimeout(
      () => apply(onTick(ref.current, Number.MAX_SAFE_INTEGER)),
      Math.max(0, state.autoDismissAt - now()),
    );
    return () => clearTimeout(id);
  }, [state, apply]);

  // Camera released (blur, background, window closed): drop any card and ignore reads.
  useEffect(() => {
    if (!active) apply(onDismiss(ref.current));
  }, [active, apply]);

  return { state, onScan, retry, dismiss };
}
