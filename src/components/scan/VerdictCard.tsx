import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef } from "react";
import { Animated, Pressable, Text, View } from "react-native";
import type { IconName } from "@/components/ui/icons";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { t } from "@/i18n";
import type { MessageKey } from "@/i18n";
import { colors } from "@/theme/tokens";

/** The five things a scan can end in (SRS §13.3). The word and the shape never vary. */
export type VerdictOutcome = "admitted" | "already" | "refused" | "queued" | "unreachable";

interface Props {
  outcome: VerdictOutcome;
  /** The student, when the server named them (never for an unreadable code). */
  name?: string;
  /** Course · reference · "meeting 2 of 4". */
  detail?: string;
  /** The reason sentence — the one thing a refused scan must tell the assistant. */
  reason?: string;
  /** What to do next: "Retry", "Find in the list". */
  action?: { label: string; onPress: () => void };
  /** An admission closes itself; say so. */
  autoDismiss?: boolean;
  /** Lets the assistant clear a card that does not close itself (refused, unreachable). */
  onDismiss?: () => void;
  testID?: string;
}

interface Look {
  word: MessageKey;
  icon: IconName;
  surface: string;
}

// Shape (icon) + word + colour, always all three (MP2) — so it reads in sunlight and for a
// colour-blind assistant. Solid status colour with white text: maximum contrast, not tinted.
const LOOK: Record<VerdictOutcome, Look> = {
  admitted: { word: "verdict.admitted", icon: "checkmark-circle", surface: "bg-success" },
  already: { word: "verdict.already", icon: "checkmark-done-circle", surface: "bg-warning" },
  refused: { word: "verdict.refused", icon: "close-circle", surface: "bg-danger" },
  queued: { word: "verdict.queued", icon: "time", surface: "bg-neutral" },
  unreachable: { word: "verdict.unreachable", icon: "cloud-offline", surface: "bg-neutral" },
};

/**
 * The memorable element (DESIGN_SYSTEM §1): a full-width stamp with one word large enough to
 * read at arm's length. Everything else in the app is quiet so this is the only loud thing.
 *
 * Announced assertively the moment it appears — the verdict is spoken, not just shown
 * (SNFR-A11Y-02). Enters with a 180 ms scale (0.96 → 1); with reduced motion, a short fade.
 */
export default function VerdictCard({
  outcome,
  name,
  detail,
  reason,
  action,
  autoDismiss = false,
  onDismiss,
  testID,
}: Props) {
  const look = LOOK[outcome];
  const word = t(look.word);
  const reduceMotion = useReducedMotion();
  const scale = useRef(new Animated.Value(reduceMotion ? 1 : 0.96)).current;
  const opacity = useRef(new Animated.Value(reduceMotion ? 0 : 1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(scale, {
        toValue: 1,
        duration: reduceMotion ? 0 : 180,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: reduceMotion ? 100 : 180,
        useNativeDriver: true,
      }),
    ]).start();
  }, [outcome, reduceMotion, scale, opacity]);

  // One sentence for the screen reader: the word first, then who, then why.
  const spoken = [word, name, reason, detail].filter(Boolean).join(". ");

  return (
    <Animated.View
      testID={testID ?? "verdict-card"}
      accessible
      accessibilityRole="alert"
      accessibilityLiveRegion="assertive"
      accessibilityLabel={spoken}
      style={{ transform: [{ scale }], opacity }}
      className={`gap-3 rounded-md p-5 ${look.surface}`}
    >
      <View className="flex-row items-center gap-3">
        <Ionicons name={look.icon} size={48} color={colors.sheet} />
        <Text
          testID="verdict-word"
          adjustsFontSizeToFit
          numberOfLines={1}
          className="flex-1 font-title-bold text-verdict text-sheet"
        >
          {word}
        </Text>
      </View>

      {name || reason || detail ? <View className="h-px bg-sheet/40" /> : null}

      {name ? <Text className="font-title text-heading text-sheet">{name}</Text> : null}
      {reason ? (
        <Text className="font-sans-semibold text-subheading text-sheet">{reason}</Text>
      ) : null}
      {detail ? <Text className="font-sans text-body text-sheet">{detail}</Text> : null}

      {action ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={action.label}
          onPress={action.onPress}
          className="mt-1 h-control items-center justify-center rounded-sm bg-sheet active:opacity-80"
        >
          <Text className="font-sans-bold text-subheading text-ink">{action.label}</Text>
        </Pressable>
      ) : null}

      {autoDismiss ? (
        <Text className="text-center font-sans text-caption text-sheet">
          {t("verdict.autoDismiss")}
        </Text>
      ) : onDismiss ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("verdict.dismiss")}
          onPress={onDismiss}
          className="h-control items-center justify-center"
        >
          <Text className="font-sans-semibold text-body text-sheet">{t("verdict.dismiss")}</Text>
        </Pressable>
      ) : null}
    </Animated.View>
  );
}
