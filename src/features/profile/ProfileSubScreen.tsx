import { usePreventRemove, useNavigation } from "@react-navigation/native";
import type { NavigationAction } from "@react-navigation/native";
import * as Clipboard from "expo-clipboard";
import Constants from "expo-constants";
import { useCallback, useRef, useState } from "react";
import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Button from "@/components/ui/Button";
import ConfirmSheet from "@/components/ui/ConfirmSheet";
import ScreenHeader from "@/components/ui/ScreenHeader";
import { useToast } from "@/components/ui/Toast";
import { getLocale, t } from "@/i18n";
import { buildDiagnostics } from "@/services/diagnostics";
import { useAppSelector } from "@/store/hooks";
import { selectLastSyncAt, selectQueue } from "@/store/slices/queue";
import ContactCentre from "../auth/components/ContactCentre";
import ChangePasswordForm from "./ChangePasswordForm";
import PersonalInfoForm from "./PersonalInfoForm";
import SettingsScreenBody from "./SettingsScreenBody";

export type ProfileSub = "personal-info" | "password" | "settings" | "help";

const TITLE = {
  "personal-info": "profile.personal",
  password: "profile.password",
  settings: "profile.settings",
  help: "profile.help",
} as const;

/**
 * One frame for the four profile sub-screens (modals): header with back, keyboard-safe scroll.
 *
 * SCN-PRO-09: a form with unsaved edits asks before it is left — by the header's back, the
 * Android back button or the iOS swipe, all of which remove the screen, which is what
 * `usePreventRemove` intercepts. A successful save leaves without asking.
 */
export default function ProfileSubScreen({
  which,
  onBack,
}: {
  which: ProfileSub;
  onBack: () => void;
}) {
  const navigation = useNavigation();
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState<NavigationAction | null>(null);
  // Set when leaving is already decided (saved, or "discard" confirmed): the guard lets it pass.
  const leaving = useRef(false);

  usePreventRemove(dirty, ({ data }) => {
    if (leaving.current) navigation.dispatch(data.action);
    else setPending(data.action);
  });

  const done = useCallback(() => {
    leaving.current = true;
    onBack();
  }, [onBack]);

  const discard = () => {
    const action = pending;
    leaving.current = true;
    setPending(null);
    if (action) navigation.dispatch(action);
  };

  let body: ReactNode;
  if (which === "personal-info") {
    body = <PersonalInfoForm onDone={done} onDirtyChange={setDirty} />;
  } else if (which === "password") {
    body = <ChangePasswordForm onDone={done} onDirtyChange={setDirty} />;
  } else if (which === "settings") {
    body = <SettingsScreenBody />;
  } else {
    body = <HelpBody />;
  }

  return (
    <SafeAreaView className="flex-1 bg-paper">
      <ScreenHeader title={t(TITLE[which])} onBack={onBack} />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="px-4 pb-8 pt-2">
          {body}
        </ScrollView>
      </KeyboardAvoidingView>

      <ConfirmSheet
        visible={pending !== null}
        destructive
        title={t("unsaved.title")}
        message={t("unsaved.body")}
        confirmLabel={t("unsaved.discard")}
        cancelLabel={t("unsaved.keep")}
        onConfirm={discard}
        onCancel={() => setPending(null)}
      />
    </SafeAreaView>
  );
}

/** Help (SCN-PRO-08): reach the centre, what to do when scanning fails, version, diagnostics. */
function HelpBody() {
  const toast = useToast();
  const queueLength = useAppSelector(selectQueue).length;
  const lastSyncAt = useAppSelector(selectLastSyncAt);

  const copyDiagnostics = async () => {
    try {
      const text = await buildDiagnostics({ queueLength, lastSyncAt, locale: getLocale() });
      await Clipboard.setStringAsync(text);
      toast.show({ tone: "success", message: t("help.diagnostics.copied") });
    } catch {
      toast.show({ tone: "error", message: t("auth.error.unknown") });
    }
  };

  return (
    <View className="gap-4">
      <Text className="font-sans text-body text-ink">{t("profile.help.body")}</Text>
      <ContactCentre whatsapp />
      <View className="gap-2">
        <Button
          variant="secondary"
          size="md"
          label={t("help.diagnostics")}
          onPress={() => void copyDiagnostics()}
        />
        <Text className="font-sans text-caption text-graphite">{t("help.diagnostics.hint")}</Text>
      </View>
      <Text className="font-sans text-caption text-graphite">
        {t("profile.version", { version: Constants.expoConfig?.version ?? "" })}
      </Text>
    </View>
  );
}
