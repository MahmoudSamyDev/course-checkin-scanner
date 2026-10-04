import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

/**
 * The OS "remove animations" setting (SNFR-A11Y-07, SCN-GEN-13). With it on, fades are ≤ 100 ms
 * and nothing moves. Defaults to `false` until the OS has answered.
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled?.()
      .then((value) => {
        if (active) setReduced(value);
      })
      .catch(() => undefined);

    const sub = AccessibilityInfo.addEventListener?.("reduceMotionChanged", setReduced);
    return () => {
      active = false;
      sub?.remove?.();
    };
  }, []);

  return reduced;
}
