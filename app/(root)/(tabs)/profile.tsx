import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { t } from "@/i18n";

// Placeholder — Profile is built in S8 (sign-out arrives with auth in S3).
export default function Profile() {
  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-paper">
      <View className="px-4 pt-3">
        <Text className="font-title text-title text-ink">{t("profile.title")}</Text>
      </View>
    </SafeAreaView>
  );
}
