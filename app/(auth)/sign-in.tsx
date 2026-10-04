import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { t } from "@/i18n";

// Bare signed-out screen for S1. The real sign-in (phone + password) is built in S3.
export default function SignIn() {
  return (
    <SafeAreaView className="flex-1 bg-paper">
      <View className="flex-1 justify-center px-4">
        <Text className="font-title text-title text-ink">{t("app.name")}</Text>
        <Text className="mt-2 font-sans text-body text-graphite">{t("signIn.title")}</Text>
      </View>
    </SafeAreaView>
  );
}
