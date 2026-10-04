import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import IconButton from "@/components/ui/IconButton";
import { backIcon } from "@/components/ui/icons";
import { t } from "@/i18n";

interface Props {
  children: ReactNode;
  /** Shows a back control at the start of the top row. */
  onBack?: () => void;
}

/**
 * Shared frame of the three auth screens: safe areas, a keyboard that never covers the field
 * being typed in, taps that still reach buttons while the keyboard is up, and scrolling only
 * when the content does not fit (a 360 × 640 phone with the keyboard open is the hard case).
 */
export default function AuthScaffold({ children, onBack }: Props) {
  return (
    <SafeAreaView className="flex-1 bg-paper">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="grow px-4 pb-4"
          showsVerticalScrollIndicator={false}
        >
          {onBack ? (
            <View className="-ms-3 items-start pt-1">
              <IconButton
                icon={backIcon()}
                accessibilityLabel={t("common.back")}
                onPress={onBack}
              />
            </View>
          ) : (
            <View className="h-3" />
          )}
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
