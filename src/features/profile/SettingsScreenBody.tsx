import { useState } from "react";
import { Text, View } from "react-native";
import Card from "@/components/ui/Card";
import Chip from "@/components/ui/Chip";
import ConfirmSheet from "@/components/ui/ConfirmSheet";
import SwitchRow from "@/components/ui/SwitchRow";
import { changeLocale, getLocale, t } from "@/i18n";
import type { Locale } from "@/i18n";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectSettings, settingChanged } from "@/store/slices/settings";
import type { ScanSettings } from "@/store/slices/settings";

/**
 * Settings (SCN-PRO-07). Language: React Native cannot flip direction live, so choosing the other
 * language says so and reloads the app on confirmation; the session survives (SCN-GEN-03).
 * Scan preferences: sound, haptics, torch default and keep-awake — saved on this phone and applied
 * the next time the camera opens (the torch and keep-awake at once if it is open).
 */
export default function SettingsScreenBody() {
  const dispatch = useAppDispatch();
  const settings = useAppSelector(selectSettings);
  const [pending, setPending] = useState<Locale | null>(null);
  const current = getLocale();

  const set =
    <K extends keyof ScanSettings>(key: K) =>
    (value: ScanSettings[K]) =>
      dispatch(settingChanged({ key, value }));

  return (
    <View className="gap-6">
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
      </View>

      <View className="gap-2">
        <Text accessibilityRole="header" className="font-sans-medium text-label text-ink">
          {t("settings.scan.title")}
        </Text>
        <Card>
          <SwitchRow
            testID="setting-sound"
            title={t("settings.sound")}
            hint={t("settings.sound.hint")}
            value={settings.sound}
            onChange={set("sound")}
          />
          <SwitchRow
            testID="setting-haptics"
            title={t("settings.haptics")}
            value={settings.haptics}
            onChange={set("haptics")}
          />
          <SwitchRow
            testID="setting-torch"
            title={t("settings.torch")}
            hint={t("settings.torch.hint")}
            value={settings.torchDefault}
            onChange={set("torchDefault")}
          />
          <SwitchRow
            testID="setting-keep-awake"
            title={t("settings.keepAwake")}
            hint={t("settings.keepAwake.hint")}
            value={settings.keepAwake}
            onChange={set("keepAwake")}
            divider={false}
          />
        </Card>
        <Text className="font-sans text-caption text-graphite">{t("settings.device")}</Text>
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
