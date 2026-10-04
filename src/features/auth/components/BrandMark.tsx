import { View } from "react-native";

/** The title-block square (DESIGN_SYSTEM §1): a framed square with one rule. Decorative. */
export default function BrandMark() {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="h-14 w-14 border-2 border-cyan-deep bg-sheet"
    >
      <View className="mt-4 h-0.5 bg-cyan-deep" />
    </View>
  );
}
