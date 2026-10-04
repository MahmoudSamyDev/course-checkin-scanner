import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";
import { PASSWORD_RULES, validatePassword } from "@/domain/password";
import type { PasswordIssue } from "@/domain/password";
import { t } from "@/i18n";
import type { MessageKey } from "@/i18n";
import { colors } from "@/theme/tokens";

const RULE_COPY: Record<PasswordIssue, MessageKey> = {
  LENGTH: "setPassword.rule.length",
  LETTER: "setPassword.rule.letter",
  DIGIT: "setPassword.rule.digit",
  EQUALS_PHONE: "setPassword.rule.equalsPhone",
  COMMON: "setPassword.rule.common",
};

interface Props {
  password: string;
  phone: string;
}

/**
 * The rules, visible **before** typing — not discovered by failing (SCN-AUTH-03). While the
 * field is empty nothing is marked (so "not a common password" is not shown as met for nothing);
 * after that each rule flips between a ring and a tick, and says so for TalkBack.
 */
export default function PasswordRules({ password, phone }: Props) {
  const touched = password.length > 0;
  const broken = new Set(validatePassword(password, phone));

  return (
    <View className="gap-2">
      <Text className="font-sans-medium text-label text-ink">{t("setPassword.rules")}</Text>
      {PASSWORD_RULES.map((rule) => {
        const met = touched && !broken.has(rule);
        const state = met ? t("setPassword.rule.met") : t("setPassword.rule.unmet");
        return (
          <View
            key={rule}
            accessible
            accessibilityLabel={`${t(RULE_COPY[rule])} — ${state}`}
            className="flex-row items-center gap-2"
          >
            <Ionicons
              name={met ? "checkmark-circle" : "ellipse-outline"}
              size={18}
              color={met ? colors.cyan : colors.concrete}
            />
            <Text className={`font-sans text-body ${met ? "text-ink" : "text-graphite"}`}>
              {t(RULE_COPY[rule])}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
