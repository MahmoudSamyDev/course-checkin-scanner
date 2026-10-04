import Constants from "expo-constants";
import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import ScreenHeader from "@/components/ui/ScreenHeader";
import { t } from "@/i18n";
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

/** One frame for the four profile sub-screens (modals): header with back, keyboard-safe scroll. */
export default function ProfileSubScreen({
  which,
  onBack,
}: {
  which: ProfileSub;
  onBack: () => void;
}) {
  let body: ReactNode;
  if (which === "personal-info") body = <PersonalInfoForm onDone={onBack} />;
  else if (which === "password") body = <ChangePasswordForm onDone={onBack} />;
  else if (which === "settings") body = <SettingsScreenBody />;
  else {
    body = (
      <View className="gap-4">
        <Text className="font-sans text-body text-ink">{t("profile.help.body")}</Text>
        <ContactCentre whatsapp />
        <Text className="font-sans text-caption text-graphite">
          {t("profile.version", { version: Constants.expoConfig?.version ?? "" })}
        </Text>
      </View>
    );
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
    </SafeAreaView>
  );
}
