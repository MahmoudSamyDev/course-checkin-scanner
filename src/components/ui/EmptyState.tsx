import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";
import { colors } from "@/theme/tokens";
import Button from "./Button";
import type { IconName } from "./icons";

export type EmptyKind = "first-use" | "no-results" | "error" | "blocked";

interface Props {
  kind: EmptyKind;
  heading: string;
  /** One sentence: what happened and what to do. */
  body: string;
  action?: { label: string; onPress: () => void };
  /** Overrides the default icon for the kind. */
  icon?: IconName;
}

const ICON: Record<EmptyKind, IconName> = {
  "first-use": "calendar-outline",
  "no-results": "search-outline",
  error: "cloud-offline-outline",
  blocked: "lock-closed-outline",
};

/**
 * A designed state, not a message (MP5): a 32 px line icon, a heading, one sentence, one
 * action. Illustration-free. Announced as a unit so TalkBack reads it in one go.
 */
export default function EmptyState({ kind, heading, body, action, icon }: Props) {
  return (
    <View testID={`empty-${kind}`} className="items-center gap-3 px-6 py-10">
      <Ionicons
        name={icon ?? ICON[kind]}
        size={32}
        color={colors.graphite}
        accessibilityElementsHidden
        importantForAccessibility="no"
      />
      <View accessible accessibilityLabel={`${heading}. ${body}`} className="items-center gap-1">
        <Text className="text-center font-title text-heading text-ink">{heading}</Text>
        <Text className="text-center font-sans text-body text-graphite">{body}</Text>
      </View>
      {action ? (
        <View className="mt-2 w-full">
          <Button
            variant={kind === "error" ? "primary" : "secondary"}
            size="md"
            label={action.label}
            onPress={action.onPress}
          />
        </View>
      ) : null}
    </View>
  );
}
