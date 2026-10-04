import { Text, View } from "react-native";
import { useIsOffline } from "@/hooks/useIsOffline";
import { t } from "@/i18n";

/**
 * Persistent, non-blocking, `warning` tone. It says what cannot be done *now* (SCN-GEN-05), and
 * is announced politely. Mounted under the header of every signed-in screen — the status colour
 * is never the only signal: square marker + words.
 */
export default function OfflineBanner() {
  const offline = useIsOffline();
  if (!offline) return null;

  return (
    <View
      accessible
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      className="flex-row items-center gap-2 border-b border-line bg-warning-bg px-4 py-2"
    >
      <View className="h-1.5 w-1.5 bg-warning" />
      <Text className="flex-1 font-sans-medium text-label text-warning">{t("offline.banner")}</Text>
    </View>
  );
}
