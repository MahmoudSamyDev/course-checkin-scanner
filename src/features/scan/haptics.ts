import * as Haptics from "expo-haptics";
import type { VerdictOutcome } from "@/components/scan/VerdictCard";

/** SCN-SCAN-09: admitted = one light tap, already = two, refused = the error pattern. Never throws. */
export async function verdictHaptic(outcome: VerdictOutcome): Promise<void> {
  try {
    if (outcome === "admitted") {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } else if (outcome === "already") {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } else {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  } catch {
    // unsupported device: silently skipped (SRS §7.5)
  }
}
