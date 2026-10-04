import { View } from "react-native";

interface Props {
  variant?: "line" | "block" | "row";
  /** Tailwind width class for a line, e.g. `w-1/2`. Defaults to full width. */
  widthClass?: string;
  /** Number of rows (variant `row`). */
  count?: number;
}

/**
 * A placeholder at the **real layout size**, so nothing shifts when the data arrives
 * (SCN-GEN-06). Static on purpose — "nothing else animates" (DESIGN_SYSTEM §5), and a shimmer
 * costs frames on a cheap phone. Hidden from screen readers; the screen announces loading.
 */
export default function Skeleton({ variant = "line", widthClass = "w-full", count = 1 }: Props) {
  if (variant === "row") {
    return (
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {Array.from({ length: count }, (_, i) => (
          <View
            key={i}
            testID="skeleton-row"
            className="h-row justify-center gap-2 border-b border-line px-4"
          >
            <View className="h-4 w-2/3 rounded-xs bg-line" />
            <View className="h-3 w-1/2 rounded-xs bg-line" />
          </View>
        ))}
      </View>
    );
  }
  if (variant === "block") {
    return (
      <View
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        className="h-24 w-full rounded-md bg-line"
      />
    );
  }
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      className={`h-4 rounded-xs bg-line ${widthClass}`}
    />
  );
}
