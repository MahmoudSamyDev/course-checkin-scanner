import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { t } from "@/i18n";

/** Shown instead of a white screen when the build is missing required configuration (B-11). */
export default function StartupError({ detail }: { detail: string }) {
  return (
    <SafeAreaView className="flex-1 bg-paper">
      <View className="flex-1 justify-center gap-3 px-4">
        <Text className="font-title text-title text-ink">{t("startup.error.title")}</Text>
        <Text className="font-sans text-body text-graphite">{t("startup.error.body")}</Text>
        {__DEV__ ? (
          <Text
            className="font-sans text-caption text-graphite"
            style={{ writingDirection: "ltr" }}
          >
            {detail}
          </Text>
        ) : null}
      </View>
    </SafeAreaView>
  );
}
