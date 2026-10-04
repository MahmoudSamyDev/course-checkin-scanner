import Constants from "expo-constants";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import ConfirmSheet from "@/components/ui/ConfirmSheet";
import ListRow from "@/components/ui/ListRow";
import OfflineBanner from "@/components/ui/OfflineBanner";
import ScreenHeader from "@/components/ui/ScreenHeader";
import { useToast } from "@/components/ui/Toast";
import { getLocale, t, tPlural } from "@/i18n";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectQueue } from "@/store/slices/queue";
import { useGetMeQuery } from "../auth/api";
import { signOut } from "../auth/signOut";

interface Props {
  onOpen: (screen: "personal-info" | "password" | "settings" | "help") => void;
}

/** Profile (SCN-PRO-01/02/06): who you are, the four sub-screens, and both ways to sign out. */
export default function ProfileScreen({ onOpen }: Props) {
  const dispatch = useAppDispatch();
  const toast = useToast();
  const { data: me } = useGetMeQuery();
  const waiting = useAppSelector(selectQueue).length;
  const [confirmQueue, setConfirmQueue] = useState(false);
  const [confirmAll, setConfirmAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const locale = getLocale();

  const signOutAll = async () => {
    setBusy(true);
    const result = await dispatch(signOut({ everywhere: true }));
    setBusy(false);
    if (!result.ok) {
      setConfirmAll(false);
      toast.show({ tone: "error", message: t("profile.signOutAll.failed") });
    }
  };

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-paper">
      <ScreenHeader title={t("profile.title")} />
      <OfflineBanner />
      <ScrollView contentContainerClassName="gap-4 px-4 pb-8 pt-2">
        {me ? (
          <Card variant="framed">
            <View className="flex-row items-center gap-3 p-4">
              <Avatar name={me.fullName.ar} uri={me.avatarUrl} size={56} />
              <View className="flex-1 gap-0.5">
                <Text className="font-title text-heading text-ink">{me.fullName[locale]}</Text>
                <Text
                  className="font-sans text-body text-graphite"
                  style={{ writingDirection: "ltr", textAlign: "left" }}
                >
                  {me.phone}
                </Text>
                <Text className="font-sans text-caption text-graphite">{t("auth.centreName")}</Text>
              </View>
              {me.isActive ? <Badge tone="success" label={t("profile.active")} /> : null}
            </View>
            <Text className="border-t border-line px-4 py-2 font-sans text-caption text-graphite">
              {t("profile.nameLocked")}
            </Text>
          </Card>
        ) : null}

        <Card>
          <ListRow title={t("profile.personal")} onPress={() => onOpen("personal-info")} />
          <ListRow title={t("profile.password")} onPress={() => onOpen("password")} />
          <ListRow title={t("profile.settings")} onPress={() => onOpen("settings")} />
          <ListRow title={t("profile.help")} onPress={() => onOpen("help")} />
        </Card>

        <View className="gap-1">
          <Button
            variant="ghost"
            size="md"
            label={t("profile.signOut")}
            onPress={() => (waiting > 0 ? setConfirmQueue(true) : void dispatch(signOut()))}
          />
          <Button
            variant="ghost"
            size="md"
            label={t("profile.signOutAll")}
            onPress={() => setConfirmAll(true)}
          />
        </View>

        <Text className="text-center font-sans text-caption text-graphite">
          {t("profile.version", { version: Constants.expoConfig?.version ?? "" })}
        </Text>
      </ScrollView>

      <ConfirmSheet
        visible={confirmQueue}
        destructive
        title={t("queue.signOut.title")}
        message={t("queue.signOut.body", { waiting: tPlural("queue.waiting", waiting) })}
        confirmLabel={t("queue.signOut.confirm")}
        onConfirm={() => void dispatch(signOut())}
        onCancel={() => setConfirmQueue(false)}
      />
      <ConfirmSheet
        visible={confirmAll}
        destructive
        title={t("profile.signOutAll.title")}
        message={t("profile.signOutAll.body")}
        confirmLabel={t("profile.signOutAll")}
        loading={busy}
        onConfirm={() => void signOutAll()}
        onCancel={() => setConfirmAll(false)}
      />
    </SafeAreaView>
  );
}
