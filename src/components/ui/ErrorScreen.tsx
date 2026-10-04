import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { t } from "@/i18n";

interface Props {
  onRetry: () => void;
  onSignOut: () => void;
}

/**
 * Branded fallback for an unrecoverable JS error (SCN-GEN-10): what happened, what it means for
 * the door, and two ways out. Never a red box, never a blank screen. Deliberately self-contained
 * — it renders when everything above it is broken, so it uses no provider and no store.
 */
export default function ErrorScreen({ onRetry, onSignOut }: Props) {
  return (
    <SafeAreaView className="flex-1 bg-paper">
      <View className="flex-1 justify-center gap-3 px-4">
        <Text accessibilityRole="header" className="font-title text-title text-ink">
          {t("error.title")}
        </Text>
        <Text className="font-sans text-body text-graphite">{t("error.body")}</Text>
      </View>
      <View className="gap-3 px-4 pb-4">
        <Pressable
          accessibilityRole="button"
          onPress={onRetry}
          className="h-primary items-center justify-center rounded-sm bg-safety active:bg-safety-press"
        >
          <Text className="font-sans-bold text-subheading text-ink">{t("error.retry")}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={onSignOut}
          className="h-control items-center justify-center rounded-sm border border-line-strong bg-sheet"
        >
          <Text className="font-sans-semibold text-subheading text-ink">{t("error.signOut")}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
