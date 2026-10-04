import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { t } from "@/i18n";
import { colors } from "@/theme/tokens";

// Cold start with no signal and no stored session. Offline scanning is blocked in V1 (SD-009),
// so there is deliberately no "continue offline" action.
export default function NoNetwork() {
  return (
    <SafeAreaView className="flex-1 bg-paper">
      <View className="flex-1 items-center justify-center gap-3 px-4">
        <Ionicons name="wifi-outline" size={32} color={colors.graphite} />
        <Text className="text-center font-title text-heading text-ink">{t("noNetwork.title")}</Text>
        <Text className="text-center font-sans text-body text-graphite">{t("noNetwork.body")}</Text>
      </View>
      <View className="px-4 pb-4">
        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace("/")}
          className="h-primary items-center justify-center rounded-sm bg-safety active:bg-safety-press"
        >
          <Text className="font-sans-bold text-subheading text-ink">{t("noNetwork.retry")}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
