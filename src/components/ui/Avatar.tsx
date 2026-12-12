import { Image } from "expo-image";
import { Text, View } from "react-native";
import { initials } from "@/domain/initials";

interface Props {
  name: string;
  uri?: string | null;
  size?: 32 | 40 | 56 | 96;
}

const box = { 32: "h-8 w-8", 40: "h-10 w-10", 56: "h-14 w-14", 96: "h-24 w-24" } as const;
const text = {
  32: "text-label",
  40: "text-subheading",
  56: "text-heading",
  96: "text-title",
} as const;

/** Photo when there is one, otherwise initials on `cyan-wash`. Decorative: the name is nearby. */
export default function Avatar({ name, uri, size = 40 }: Props) {
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      className={`${box[size]} items-center justify-center overflow-hidden rounded-full bg-cyan-wash`}
    >
      {uri ? (
        <Image
          source={{ uri }}
          style={{ width: "100%", height: "100%" }}
          contentFit="cover"
          transition={0}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <Text className={`font-title ${text[size]} text-ink`}>{initials(name)}</Text>
      )}
    </View>
  );
}
