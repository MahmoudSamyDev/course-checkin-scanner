import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Button from "@/components/ui/Button";
import OfflineBanner from "@/components/ui/OfflineBanner";
import { useGetMeQuery } from "@/features/auth/api";
import DevLinks from "@/features/dev/DevLinks";
import { signOut } from "@/features/auth/signOut";
import { getLocale, t } from "@/i18n";
import { useAppDispatch } from "@/store/hooks";

// Placeholder — the real Profile (identity card, settings, sign out of all devices behind a
// ConfirmSheet) is built in S8. Until then it shows who is signed in and can sign out, so the
// auth flow can be exercised on a device.
export default function Profile() {
  const dispatch = useAppDispatch();
  const { data: me } = useGetMeQuery();

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-paper">
      <View className="gap-1 px-4 pt-3">
        <Text className="font-title text-title text-ink">{t("profile.title")}</Text>
        {me ? (
          <>
            <Text className="font-sans-semibold text-subheading text-ink">
              {me.fullName[getLocale()]}
            </Text>
            <Text className="font-sans text-body text-graphite" style={{ writingDirection: "ltr" }}>
              {me.phone}
            </Text>
          </>
        ) : null}
      </View>
      <OfflineBanner />
      <View className="mt-6 px-4">
        <Button
          variant="secondary"
          label={t("profile.signOut")}
          onPress={() => void dispatch(signOut())}
        />
      </View>
      <DevLinks />
    </SafeAreaView>
  );
}
