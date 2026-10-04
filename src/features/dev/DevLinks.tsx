import { router } from "expo-router";
import { View } from "react-native";
import Button from "@/components/ui/Button";

/** Development builds only: shortcuts to the dev tools. Renders nothing in a release build. */
export default function DevLinks() {
  if (!__DEV__) return null;

  return (
    <View className="gap-2 px-4 pt-6">
      <Button
        variant="ghost"
        size="md"
        label="Dev panel — mock clock & fixtures"
        onPress={() => router.push("/dev-panel")}
      />
      <Button
        variant="ghost"
        size="md"
        label="Component gallery (dev)"
        onPress={() => router.push("/gallery")}
      />
    </View>
  );
}
