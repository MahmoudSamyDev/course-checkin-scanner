import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import OfflineBanner from "@/components/ui/OfflineBanner";
import DevLinks from "@/features/dev/DevLinks";
import { t } from "@/i18n";

// Placeholder — Home (the active meeting) is built in S6.
export default function Home() {
  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-paper">
      <View className="px-4 pt-3">
        <Text className="font-title text-title text-ink">{t("home.title")}</Text>
      </View>
      <OfflineBanner />
      <DevLinks />
    </SafeAreaView>
  );
}
