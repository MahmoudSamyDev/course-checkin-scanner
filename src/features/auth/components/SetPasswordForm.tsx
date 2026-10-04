import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Text, View } from "react-native";
import Button from "@/components/ui/Button";
import Field from "@/components/ui/Field";
import InlineNotice from "@/components/ui/InlineNotice";
import Input from "@/components/ui/Input";
import { t } from "@/i18n";
import type { MessageKey } from "@/i18n";
import { getApiError } from "@/services/apiError";
import { useSetPasswordMutation } from "../api";
import { mapSetPasswordError } from "../errors";
import type { SetPasswordFailure } from "../errors";
import { setPasswordSchema } from "../schema";
import type { SetPasswordValues } from "../schema";
import PasswordRules from "./PasswordRules";

interface Props {
  activationTicket: string;
  /** National form — the password may not equal it (SCN-AUTH-03). */
  phone: string;
  /** The ticket expired: back to the start of activation. */
  onRestart: () => void;
}

/** The first password (SCN-AUTH-02/03). Rules are on screen before the first keystroke. */
export default function SetPasswordForm({ activationTicket, phone, onRestart }: Props) {
  const [setPassword, { isLoading }] = useSetPasswordMutation();
  const [failure, setFailure] = useState<SetPasswordFailure | null>(null);
  const schema = useMemo(() => setPasswordSchema(phone), [phone]);

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<SetPasswordValues>({
    resolver: zodResolver(schema),
    defaultValues: { password: "" },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  const onSubmit = handleSubmit(async ({ password }) => {
    setFailure(null);
    try {
      await setPassword({ activationTicket, password }).unwrap();
      // Success flips the auth status; the (auth) layout redirects to Home.
    } catch (error) {
      setFailure(mapSetPasswordError(getApiError(error)));
    }
  });

  const message = errors.password?.message;
  const error =
    failure?.kind === "rejected"
      ? t("setPassword.error.rejected")
      : message
        ? t(message as MessageKey)
        : undefined;

  return (
    <View className="grow justify-between gap-6 pt-2">
      <View className="gap-5">
        <View className="gap-2">
          <Text accessibilityRole="header" className="font-title text-title text-ink">
            {t("setPassword.title")}
          </Text>
          <Text className="font-sans text-body text-graphite">{t("setPassword.subtitle")}</Text>
        </View>

        <PasswordRules password={watch("password")} phone={phone} />

        <Field label={t("auth.password.label")} error={error}>
          <Controller
            control={control}
            name="password"
            render={({ field: { value, onChange, onBlur } }) => (
              <Input
                value={value}
                onChangeText={(v) => {
                  onChange(v);
                  if (failure?.kind === "rejected") setFailure(null);
                }}
                onBlur={onBlur}
                password
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="newPassword"
                autoComplete="new-password"
                returnKeyType="go"
                onSubmitEditing={() => void onSubmit()}
              />
            )}
          />
        </Field>

        {failure && failure.kind !== "rejected" ? (
          <InlineNotice
            testID="set-password-failure"
            tone="danger"
            message={
              failure.kind === "ticketExpired"
                ? t("setPassword.error.ticketExpired")
                : failure.kind === "network"
                  ? t("auth.error.network")
                  : t("auth.error.unknown")
            }
          />
        ) : null}
      </View>

      <View className="gap-1">
        <Button
          label={t("setPassword.submit")}
          onPress={() => void onSubmit()}
          loading={isLoading}
        />
        {failure?.kind === "ticketExpired" ? (
          <Button variant="ghost" size="md" label={t("activate.title")} onPress={onRestart} />
        ) : null}
      </View>
    </View>
  );
}
