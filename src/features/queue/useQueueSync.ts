import { useEffect, useRef } from "react";
import { backoffMs } from "@/domain/queue";
import { useIsOffline } from "@/hooks/useIsOffline";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectQueue } from "@/store/slices/queue";
import { flushQueue } from "./flush";

/**
 * Sends the queue by itself when the connection is back (SCN-QUE-03), retrying with exponential
 * backoff while anything is still waiting. Mounted once, in the signed-in layout. "Send now" on
 * Home calls `flushQueue` directly.
 *
 * The effect depends on *whether* scans are waiting, not *how many*: each acknowledged batch
 * shrinks the queue, and re-running on every batch used to cancel the run that was mid-flush —
 * so a later batch that failed was never retried.
 */
export function useQueueSync(): void {
  const dispatch = useAppDispatch();
  const offline = useIsOffline();
  const hasWaiting = useAppSelector(selectQueue).length > 0;
  const attempt = useRef(0);

  useEffect(() => {
    if (offline || !hasWaiting) {
      attempt.current = 0;
      return;
    }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const run = async () => {
      const result = await dispatch(flushQueue());
      if (cancelled) return;
      if (result.ok && !result.skipped && result.remaining === 0) {
        attempt.current = 0;
        return;
      }
      // Unreachable, another flush was running ("Send now"), or the server did not acknowledge
      // every entry: try again later.
      timer = setTimeout(() => void run(), backoffMs(attempt.current));
      attempt.current += 1;
    };
    void run();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [offline, hasWaiting, dispatch]);
}
