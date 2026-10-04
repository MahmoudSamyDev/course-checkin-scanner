import { zodResolver } from "@hookform/resolvers/zod";
import { useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Text, View } from "react-native";
import type { TextInput } from "react-native";
import Button from "@/components/ui/Button";
import Field from "@/components/ui/Field";
import InlineNotice from "@/components/ui/InlineNotice";
import Input from "@/components/ui/Input";
import { normalizePhone, toE164 } from "@/domain/phone";
import type { SessionEndReason } from "@/domain/auth";
import { t } from "@/i18n";
import type { MessageKey } from "@/i18n";
import { formatWait } from "@/i18n/format";
import { getApiError } from "@/services/apiError";
import { getDeviceInfo } from "@/services/device";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { noticeDismissed, selectAuthNotice } from "@/store/slices/auth";
import { useLoginMutation } from "../api";
import { mapSignInError } from "../errors";
import type { SignInFailure } from "../errors";
import { signInSchema } from "../schema";
import type { SignInValues } from "../schema";
import BrandMark from "./BrandMark";
import ContactCentre from "./ContactCentre";

const NOTICE_COPY: Record<SessionEndReason, MessageKey> = {
  sessionExpired: "auth.notice.sessionExpired",
  inactive: "auth.notice.inactive",
  revoked: "auth.notice.revoked",
};

function failureMessage(failure: SignInFailure): string {
  switch (failure.kind) {
    case "credentials":
      return t("auth.error.credentials");
    case "rateLimited":
      return t("auth.error.rateLimited", { duration: formatWait(failure.retryAfterSeconds) });
    case "inactive":
      return t("auth.error.inactive");
    case "network":
      return t("auth.error.network");
    default:
      return t("auth.error.unknown");
  }
}

const fieldError = (message?: string) => (message ? t(message as MessageKey) : undefined);

interface Props {
  onActivate: () => void;
}

/**
 * SCN-AUTH-01/07/09/10/13. One question: "can I get in?". Phone (with the +20 cell) and
 * password, a single generic failure message, the way to activate, and — because there is no
 * self-service reset and no sign-up — the way to reach the centre.
 */
export default function SignInForm({ onActivate }: Props) {
  const dispatch = useAppDispatch();
  const notice = useAppSelector(selectAuthNotice);
  const [login, { isLoading }] = useLoginMutation();
  const [failure, setFailure] = useState<SignInFailure | null>(null);
  const [showForgot, setShowForgot] = useState(false);
  const passwordRef = useRef<TextInput>(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { phone: "", password: "" },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  const onSubmit = handleSubmit(async (values) => {
    setFailure(null);
    const national = normalizePhone(values.phone);
    if (!national) return; // the schema already guarantees this

    try {
      await login({
        phone: toE164(national),
        password: values.password,
        device: await getDeviceInfo(),
      }).unwrap();
      // Success flips the auth status; the (auth) layout redirects to Home.
    } catch (error) {
      setFailure(mapSignInError(getApiError(error)));
    }
  });

  return (
    <View className="grow justify-between gap-6 pt-4">
      <View className="gap-5">
        <View className="gap-3">
          <BrandMark />
          <View className="gap-1">
            <Text accessibilityRole="header" className="font-title text-title text-ink">
              {t("app.name")}
            </Text>
            <Text className="font-sans text-body text-graphite">{t("auth.centreName")}</Text>
          </View>
        </View>

        {notice ? (
          <InlineNotice
            testID="session-notice"
            tone={notice === "sessionExpired" ? "info" : "warning"}
            message={t(NOTICE_COPY[notice])}
          />
        ) : null}

        <Field label={t("auth.phone.label")} error={fieldError(errors.phone?.message)}>
          <Controller
            control={control}
            name="phone"
            render={({ field: { value, onChange, onBlur } }) => (
              <Input
                value={value}
                onChangeText={(v) => {
                  onChange(v);
                  if (notice) dispatch(noticeDismissed());
                }}
                onBlur={onBlur}
                prefix={t("auth.phone.prefix")}
                ltr
                keyboardType="phone-pad"
                textContentType="telephoneNumber"
                autoComplete="tel"
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
                blurOnSubmit={false}
              />
            )}
          />
        </Field>

        <Field label={t("auth.password.label")} error={fieldError(errors.password?.message)}>
          <Controller
            control={control}
            name="password"
            render={({ field: { value, onChange, onBlur } }) => (
              <Input
                inputRef={passwordRef}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                password
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="password"
                autoComplete="current-password"
                returnKeyType="go"
                onSubmitEditing={() => void onSubmit()}
              />
            )}
          />
        </Field>

        {failure ? (
          <InlineNotice testID="sign-in-failure" tone="danger" message={failureMessage(failure)} />
        ) : null}

        <Button
          label={t("auth.signIn.submit")}
          onPress={() => void onSubmit()}
          loading={isLoading}
        />

        <View className="gap-1">
          <Button variant="ghost" size="md" label={t("auth.link.activate")} onPress={onActivate} />
          <Button
            variant="ghost"
            size="md"
            label={t("auth.link.forgot")}
            onPress={() => setShowForgot((s) => !s)}
          />
        </View>

        {showForgot ? (
          <InlineNotice tone="info" message={t("auth.forgot.body")}>
            <ContactCentre call={false} whatsapp />
          </InlineNotice>
        ) : null}
      </View>

      <View className="gap-3">
        <Text className="font-sans text-caption text-graphite">{t("auth.accounts.notice")}</Text>
        <ContactCentre />
      </View>
    </View>
  );
}
