import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { colors } from "@/theme/tokens";
import { nextIcon } from "./icons";

interface Props {
  title: string;
  subtitle?: string;
  /** Avatar or icon at the start. */
  leading?: ReactNode;
  /** A `Badge` or short text at the end. */
  trailing?: ReactNode;
  /** Shows the (direction-aware) chevron and makes the row a button. */
  onPress?: () => void;
  /** `roster` = the 72 px two-line student row; `item` = a 56 px list item. */
  size?: "item" | "roster";
  selected?: boolean;
  /** Overrides the spoken label (default: title + subtitle). */
  accessibilityLabel?: string;
  testID?: string;
}

/**
 * Profile navigation and the roster. Fixed height so a `FlatList` can use `getItemLayout`
 * (SNFR-PERF-04). The chevron is chosen by direction — React Native does not mirror glyphs.
 */
export default function ListRow({
  title,
  subtitle,
  leading,
  trailing,
  onPress,
  size = "item",
  selected = false,
  accessibilityLabel,
  testID,
}: Props) {
  const content = (
    <>
      {leading ? <View className="me-3">{leading}</View> : null}
      <View className="flex-1 justify-center">
        <Text numberOfLines={1} className="font-sans-semibold text-subheading text-ink">
          {title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={1} className="font-sans text-caption text-graphite">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing ? <View className="ms-3">{trailing}</View> : null}
      {onPress ? (
        <Ionicons
          name={nextIcon()}
          size={20}
          color={colors.concrete}
          style={{ marginStart: 8 }}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
      ) : null}
    </>
  );

  const className = `flex-row items-center border-b border-line px-4 ${
    size === "roster" ? "h-row" : "h-list-item"
  } ${selected ? "bg-cyan-wash" : "bg-sheet"}`;

  if (!onPress) {
    return (
      <View
        testID={testID}
        accessible
        accessibilityLabel={accessibilityLabel ?? (subtitle ? `${title}, ${subtitle}` : title)}
        className={className}
      >
        {content}
      </View>
    );
  }
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? (subtitle ? `${title}, ${subtitle}` : title)}
      accessibilityState={{ selected }}
      onPress={onPress}
      className={`${className} active:bg-cyan-wash`}
    >
      {content}
    </Pressable>
  );
}
