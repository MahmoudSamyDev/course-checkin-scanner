import { useEffect, useRef } from "react";
import { backoffMs } from "@/domain/queue";
import { useIsOffline } from "@/hooks/useIsOffline";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectQueue } from "@/store/slices/queue";
import { flushQueue } from "./flush";

/**
 * Sends the queue by itself when the connection is back (SCN-QUE-03), retrying with exponential
 * backoff while the server is unreachable. Mounted once, in the signed-in layout. "Send now"
 * on Home calls `flushQueue` directly.
 */
export function useQueueSync(): void {
  const dispatch = useAppDispatch();
  const offline = useIsOffline();
  const waiting = useAppSelector(selectQueue).length;
  const attempt = useRef(0);

  useEffect(() => {
    if (offline || waiting === 0) {
      attempt.current = 0;
      return;
    }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    const run = async () => {
      const result = await dispatch(flushQueue());
      if (cancelled) return;
      if (result.ok) {
        attempt.current = 0;
      } else {
        timer = setTimeout(() => void run(), backoffMs(attempt.current));
        attempt.current += 1;
      }
    };
    void run();

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // Re-run when connectivity returns or the number of waiting scans changes.
  }, [offline, waiting, dispatch]);
}
