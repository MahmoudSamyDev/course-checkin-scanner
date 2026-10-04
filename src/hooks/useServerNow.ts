import { useEffect, useState } from "react";
import { now } from "@/services/serverClock";

/**
 * Server time, re-read every `intervalMs` (default 1 s). One interval per component that needs a
 * ticking value — the window gauge — not a re-render of the whole screen (engineering §7).
 * The device clock is only ever *corrected* by the server offset; it decides nothing.
 */
export function useServerNow(intervalMs = 1000): number {
  const [value, setValue] = useState(() => now());

  useEffect(() => {
    setValue(now());
    const id = setInterval(() => setValue(now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);

  return value;
}
