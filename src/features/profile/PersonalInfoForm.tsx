import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Text, View } from "react-native";
import { z } from "zod";
import Button from "@/components/ui/Button";
import Field from "@/components/ui/Field";
import InlineNotice from "@/components/ui/InlineNotice";
import Input from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { getLocale, t } from "@/i18n";
import type { MessageKey } from "@/i18n";
import { getApiError } from "@/services/apiError";
import { useGetMeQuery } from "../auth/api";
import { useUpdateEmailMutation } from "./api";

const schema = z.object({
  email: z
    .string()
    .trim()
    .refine(
      (v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v),
      "profile.email.invalid" satisfies MessageKey,
    ),
});
type Values = z.infer<typeof schema>;

/** SCN-PRO-02/03: the name is read-only; the email is optional and freely editable. */
export default function PersonalInfoForm({ onDone }: { onDone: () => void }) {
  const toast = useToast();
  const { data: me } = useGetMeQuery();
  const [update, { isLoading }] = useUpdateEmailMutation();
  const [failed, setFailed] = useState(false);

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    values: { email: me?.email ?? "" },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  const onSubmit = handleSubmit(async ({ email }) => {
    setFailed(false);
    try {
      await update({ email: email === "" ? null : email }).unwrap();
      toast.show({ tone: "success", message: t("profile.saved") });
      onDone();
    } catch (error) {
      if (getApiError(error).fields.email)
        setError("email", { message: "profile.email.invalid" satisfies MessageKey });
      else setFailed(true);
    }
  });

  return (
    <View className="gap-5">
      <View className="gap-1">
        <Text className="font-sans-semibold text-subheading text-ink">
          {me?.fullName[getLocale()]}
        </Text>
        <Text className="font-sans text-caption text-graphite">{t("profile.nameLocked")}</Text>
      </View>
      <Field
        label={t("profile.email")}
        error={errors.email?.message ? t(errors.email.message as MessageKey) : undefined}
      >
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
      {failed ? <InlineNotice tone="danger" message={t("auth.error.network")} /> : null}
      <Button label={t("profile.save")} onPress={() => void onSubmit()} loading={isLoading} />
    </View>
  );
}
