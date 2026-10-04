import { useState } from "react";
import { Text, View } from "react-native";
import Chip from "@/components/ui/Chip";
import ConfirmSheet from "@/components/ui/ConfirmSheet";
import { changeLocale, getLocale, t } from "@/i18n";
import type { Locale } from "@/i18n";

/**
 * Language (SCN-PRO-07, SCN-GEN-03): React Native cannot flip direction live, so choosing the
 * other language says so and reloads the app on confirmation; the session survives.
 * Sound, haptics, torch default and keep-awake settings are not built yet (Should).
 */
export default function SettingsScreenBody() {
  const [pending, setPending] = useState<Locale | null>(null);
  const current = getLocale();

  return (
    <View className="gap-3">
      <Text className="font-sans-medium text-label text-ink">{t("profile.language")}</Text>
      <View className="flex-row gap-2">
        {(["ar", "en"] as const).map((l) => (
          <Chip
            key={l}
            label={t(l === "ar" ? "profile.language.ar" : "profile.language.en")}
            selected={current === l}
            onPress={() => (l === current ? undefined : setPending(l))}
          />
        ))}
      </View>
      <ConfirmSheet
        visible={pending !== null}
        title={t("profile.language.confirmTitle")}
        message={t("profile.language.confirmBody")}
        confirmLabel={t("profile.language.confirm")}
        onConfirm={() => pending && void changeLocale(pending)}
        onCancel={() => setPending(null)}
      />
    </View>
  );
}
