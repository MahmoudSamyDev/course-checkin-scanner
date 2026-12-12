import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Text, View } from "react-native";
import { z } from "zod";
import Button from "@/components/ui/Button";
import Field from "@/components/ui/Field";
import InlineNotice from "@/components/ui/InlineNotice";
import Input from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { isValidEgyptianMobile, normalizePhone, toE164 } from "@/domain/phone";
import { getLocale, t } from "@/i18n";
import type { MessageKey } from "@/i18n";
import { getApiError } from "@/services/apiError";
import { useGetMeQuery } from "../auth/api";
import { useUpdateMeMutation } from "./api";
import AvatarEditor from "./AvatarEditor";

const key = (k: MessageKey) => k;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** `currentPhone` is the national form on file: the password is needed only when it changes. */
function schemaFor(currentPhone: string) {
  return z
    .object({
      email: z
        .string()
        .trim()
        .refine((v) => v === "" || EMAIL.test(v), key("profile.email.invalid")),
      phone: z
        .string()
        .trim()
        .min(1, key("auth.phone.required"))
        .refine(isValidEgyptianMobile, key("auth.phone.invalid")),
      currentPassword: z.string(),
    })
    .superRefine((v, ctx) => {
      if (normalizePhone(v.phone) !== currentPhone && v.currentPassword === "") {
        ctx.addIssue({
          code: "custom",
          path: ["currentPassword"],
          message: key("auth.password.required"),
        });
      }
    });
}
type Values = { email: string; phone: string; currentPassword: string };

interface Props {
  /** Saved: leave the screen (the guard is told to let this one through). */
  onDone: () => void;
  /** Unsaved edits exist — the screen asks before leaving (SCN-PRO-09). */
  onDirtyChange?: (dirty: boolean) => void;
}

/**
 * SCN-PRO-02/03/04. The name is read-only; the photo is saved on its own; the email is optional
 * and freely editable; the phone is the sign-in identity, so changing it asks for the current
 * password in the same form, can come back `PHONE_TAKEN`, and signs the other devices out.
 */
export default function PersonalInfoForm({ onDone, onDirtyChange }: Props) {
  const toast = useToast();
  const { data: me } = useGetMeQuery();
  const [update, { isLoading }] = useUpdateMeMutation();
  const [failed, setFailed] = useState(false);
  const currentPhone = me?.phone ?? "";
  const schema = useMemo(() => schemaFor(currentPhone), [currentPhone]);

  const {
    control,
    handleSubmit,
    setError,
    watch,
    formState: { errors, isDirty },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    values: { email: me?.email ?? "", phone: currentPhone, currentPassword: "" },
    // A profile refresh (e.g. after a photo upload) must not wipe what is being typed.
    resetOptions: { keepDirtyValues: true },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  useEffect(() => onDirtyChange?.(isDirty), [isDirty, onDirtyChange]);

  const phoneChanged = normalizePhone(watch("phone")) !== currentPhone;

  const onSubmit = handleSubmit(async ({ email, phone, currentPassword }) => {
    setFailed(false);
    const national = normalizePhone(phone);
    const body: { email?: string | null; phone?: string; currentPassword?: string } = {};
    if (email !== (me?.email ?? "")) body.email = email === "" ? null : email;
    if (national && national !== currentPhone) {
      body.phone = toE164(national);
      body.currentPassword = currentPassword;
    }
    if (Object.keys(body).length === 0) {
      onDone();
      return;
    }

    try {
      await update(body).unwrap();
      toast.show({
        tone: "success",
        message: body.phone ? t("profile.phone.changed") : t("profile.saved"),
      });
      onDone();
    } catch (error) {
      const e = getApiError(error);
      let mapped = false;
      if (e.fields.currentPassword) {
        setError("currentPassword", { message: key("profile.password.wrongCurrent") });
        mapped = true;
      }
      if (e.code === "PHONE_TAKEN" || e.fields.phone === "TAKEN") {
        setError("phone", { message: key("profile.phone.taken") });
        mapped = true;
      } else if (e.fields.phone) {
        setError("phone", { message: key("auth.phone.invalid") });
        mapped = true;
      }
      if (e.fields.email) {
        setError("email", { message: key("profile.email.invalid") });
        mapped = true;
      }
      if (!mapped) setFailed(true);
    }
  });

  const msg = (m?: string) => (m ? t(m as MessageKey) : undefined);

  return (
    <View className="gap-5">
      <AvatarEditor />

      <View className="gap-1">
        <Text className="font-sans-semibold text-subheading text-ink">
          {me?.fullName[getLocale()]}
        </Text>
        <Text className="font-sans text-caption text-graphite">{t("profile.nameLocked")}</Text>
      </View>

      <Field label={t("profile.email")} error={msg(errors.email?.message)}>
        <Controller
          control={control}
          name="email"
          render={({ field: { value, onChange, onBlur } }) => (
            <Input
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              ltr
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
            />
          )}
        />
      </Field>

      <Field
        label={t("auth.phone.label")}
        hint={t("profile.phone.hint")}
        error={msg(errors.phone?.message)}
      >
        <Controller
          control={control}
          name="phone"
          render={({ field: { value, onChange, onBlur } }) => (
            <Input
              value={value}
              onChangeText={onChange}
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

      {phoneChanged ? (
        <Field label={t("profile.password.current")} error={msg(errors.currentPassword?.message)}>
          <Controller
            control={control}
            name="currentPassword"
            render={({ field: { value, onChange, onBlur } }) => (
              <Input
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                password
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="current-password"
                textContentType="password"
              />
            )}
          />
        </Field>
      ) : null}

      {failed ? <InlineNotice tone="danger" message={t("auth.error.network")} /> : null}
      <Button label={t("profile.save")} onPress={() => void onSubmit()} loading={isLoading} />
    </View>
  );
}
