import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Text, View } from "react-native";
import Button from "@/components/ui/Button";
import CodeInput from "@/components/ui/CodeInput";
import Field from "@/components/ui/Field";
import InlineNotice from "@/components/ui/InlineNotice";
import Input from "@/components/ui/Input";
import { normalizePhone, toE164 } from "@/domain/phone";
import { t, tPlural } from "@/i18n";
import type { MessageKey } from "@/i18n";
import { getApiError } from "@/services/apiError";
import { getDeviceInfo } from "@/services/device";
import { useActivateMutation } from "../api";
import { mapActivationError } from "../errors";
import type { ActivationFailure } from "../errors";
import { activateSchema } from "../schema";
import type { ActivateValues } from "../schema";

const fieldError = (message?: string) => (message ? t(message as MessageKey) : undefined);

/** The error under the code field for the outcomes that belong to it. */
function codeError(failure: ActivationFailure | null): string | undefined {
  if (failure?.kind === "invalidCode") {
    const attempts =
      failure.attemptsRemaining === null
        ? ""
        : ` — ${tPlural("auth.attempts", failure.attemptsRemaining)}`;
    return `${t("activate.error.invalid")}${attempts}`;
  }
  if (failure?.kind === "expired") return t("activate.error.expired");
  return undefined;
}

interface Props {
  onActivated: (result: { activationTicket: string; phone: string }) => void;
  onSignIn: () => void;
}

/** SCN-AUTH-02, SBR-13, SAC-01. Phone + the 8-character code the centre issued. */
export default function ActivateForm({ onActivated, onSignIn }: Props) {
  const [activate, { isLoading }] = useActivateMutation();
  const [failure, setFailure] = useState<ActivationFailure | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ActivateValues>({
    resolver: zodResolver(activateSchema),
    defaultValues: { phone: "", code: "" },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  const onSubmit = handleSubmit(async (values) => {
    setFailure(null);
    const national = normalizePhone(values.phone);
    if (!national) return;

    try {
      const { activationTicket } = await activate({
        phone: toE164(national),
        code: values.code,
        device: await getDeviceInfo(),
      }).unwrap();
      onActivated({ activationTicket, phone: national });
    } catch (error) {
      setFailure(mapActivationError(getApiError(error)));
    }
  });

  const phoneError =
    failure?.kind === "phone" ? t("auth.phone.invalid") : fieldError(errors.phone?.message);
  const noticeFailure =
    failure && ["locked", "alreadyActive", "network", "unknown"].includes(failure.kind)
      ? failure
      : null;

  return (
    <View className="grow justify-between gap-6 pt-2">
      <View className="gap-5">
        <View className="gap-2">
          <Text accessibilityRole="header" className="font-title text-title text-ink">
            {t("activate.title")}
          </Text>
          <Text className="font-sans text-body text-graphite">{t("activate.subtitle")}</Text>
        </View>

        <Field label={t("auth.phone.label")} error={phoneError}>
          <Controller
            control={control}
            name="phone"
            render={({ field: { value, onChange, onBlur } }) => (
              <Input
                value={value}
                onChangeText={(v) => {
                  onChange(v);
                  if (failure?.kind === "phone") setFailure(null);
                }}
                onBlur={onBlur}
                prefix={t("auth.phone.prefix")}
                ltr
                keyboardType="phone-pad"
                textContentType="telephoneNumber"
                autoComplete="tel"
              />
            )}
          />
        </Field>

        <Field
          label={t("activate.code.label")}
          hint={t("activate.code.hint")}
          error={codeError(failure) ?? fieldError(errors.code?.message)}
        >
          <Controller
            control={control}
            name="code"
            render={({ field: { value, onChange } }) => (
              <CodeInput
                value={value}
                onChange={(v) => {
                  onChange(v);
                  if (failure?.kind === "invalidCode" || failure?.kind === "expired") {
                    setFailure(null);
                  }
                }}
              />
            )}
          />
        </Field>

        {noticeFailure ? (
          <InlineNotice
            testID="activate-failure"
            tone={noticeFailure.kind === "alreadyActive" ? "info" : "danger"}
            message={noticeText(noticeFailure)}
          />
        ) : null}
      </View>

      <View className="gap-1">
        <Button label={t("activate.submit")} onPress={() => void onSubmit()} loading={isLoading} />
        {failure?.kind === "alreadyActive" ? (
          <Button variant="ghost" size="md" label={t("auth.signIn.submit")} onPress={onSignIn} />
        ) : null}
      </View>
    </View>
  );
}

function noticeText(failure: ActivationFailure): string {
  switch (failure.kind) {
    case "locked":
      return t("activate.error.locked");
    case "alreadyActive":
      return t("activate.error.alreadyActive");
    case "network":
      return t("auth.error.network");
    default:
      return t("auth.error.unknown");
  }
}
