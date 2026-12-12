import { applyResults, splitExpired, toBatches } from "@/domain/queue";
import type { ReportLine } from "@/domain/queue";
import { now } from "@/services/serverClock";
import {
  entriesReplaced,
  reportAdded,
  syncAnswered,
  selectQueue,
  selectSyncing,
  syncingSet,
} from "@/store/slices/queue";
import type { AppDispatch, RootState } from "@/store/store";
import { checkinApi } from "../checkin/api";

/**
 * Send the queue (SCN-QUE-03/04/05/06). Expired entries (> 24 h) are dropped and reported; the
 * rest go out in batches of 25, oldest first. An entry leaves the queue **only when the server
 * acknowledged it**, and progress is saved after every batch — so a drop mid-flush loses nothing
 * and the same `clientScanId` can never record twice (SBR-07).
 *
 * Returns `ok: false` when the server could not be reached, `skipped: true` when another flush
 * was already running, and `remaining` — what is still waiting afterwards (unreachable, or not
 * acknowledged). The caller retries with backoff while anything remains.
 */
export interface FlushResult {
  ok: boolean;
  sent: number;
  remaining: number;
  skipped: boolean;
}

export function flushQueue() {
  return async (dispatch: AppDispatch, getState: () => RootState): Promise<FlushResult> => {
    const waiting = selectQueue(getState()).length;
    if (selectSyncing(getState()) || waiting === 0) {
      return { ok: true, sent: 0, remaining: waiting, skipped: waiting > 0 };
    }
    dispatch(syncingSet(true));

    const { fresh, expired } = splitExpired(selectQueue(getState()), now());
    const lines: ReportLine[] = expired.map((e) => ({
      clientScanId: e.clientScanId,
      kind: "EXPIRED",
      verdict: null,
    }));
    const drop = new Set(expired.map((e) => e.clientScanId));
    let ok = true;
    let sent = 0;

    for (const batch of toBatches(fresh)) {
      const res = await dispatch(checkinApi.endpoints.syncCheckIns.initiate({ scans: batch }));
      if ("error" in res || !res.data) {
        ok = false;
        break;
      }
      const { remaining, lines: got } = applyResults(batch, res.data.results as never);
      const stay = new Set(remaining.map((e) => e.clientScanId));
      for (const e of batch) if (!stay.has(e.clientScanId)) drop.add(e.clientScanId);
      lines.push(...got);
      sent += got.length;
      dispatch(syncAnswered(now()));
      // Save progress now: only acknowledged entries leave.
      dispatch(entriesReplaced(selectQueue(getState()).filter((e) => !drop.has(e.clientScanId))));
    }

    dispatch(entriesReplaced(selectQueue(getState()).filter((e) => !drop.has(e.clientScanId))));
    if (lines.length > 0) dispatch(reportAdded(lines));
    dispatch(syncingSet(false));
    return { ok, sent, remaining: selectQueue(getState()).length, skipped: false };
  };
}
