import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { View } from "react-native";
import { z } from "zod";
import Button from "@/components/ui/Button";
import Field from "@/components/ui/Field";
import InlineNotice from "@/components/ui/InlineNotice";
import Input from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { validatePassword } from "@/domain/password";
import { t } from "@/i18n";
import type { MessageKey } from "@/i18n";
import { getApiError } from "@/services/apiError";
import PasswordRules from "../auth/components/PasswordRules";
import { useChangePasswordMutation } from "./api";
import { useGetMeQuery } from "../auth/api";

const key = (k: MessageKey) => k;

function schemaFor(phone: string) {
  return z
    .object({
      currentPassword: z.string().min(1, key("auth.password.required")),
      newPassword: z
        .string()
        .min(1, key("auth.password.required"))
        .refine((p) => validatePassword(p, phone).length === 0, key("setPassword.error.rejected")),
      confirm: z.string(),
    })
    .refine((v) => v.newPassword === v.confirm, {
      path: ["confirm"],
      message: key("profile.password.mismatch"),
    });
}
type Values = { currentPassword: string; newPassword: string; confirm: string };
const msg = (m?: string) => (m ? t(m as MessageKey) : undefined);

/** SCN-PRO-05: current + new + confirm, same rules as activation, server errors on their fields. */
export default function ChangePasswordForm({
  onDone,
  onDirtyChange,
}: {
  onDone: () => void;
  /** Unsaved edits exist — the screen asks before leaving (SCN-PRO-09). */
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const toast = useToast();
  const { data: me } = useGetMeQuery();
  const [change, { isLoading }] = useChangePasswordMutation();
  const [failed, setFailed] = useState(false);
  const schema = useMemo(() => schemaFor(me?.phone ?? ""), [me?.phone]);

  const {
    control,
    handleSubmit,
    setError,
    watch,
    formState: { errors, isDirty },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { currentPassword: "", newPassword: "", confirm: "" },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  useEffect(() => onDirtyChange?.(isDirty), [isDirty, onDirtyChange]);

  const onSubmit = handleSubmit(async ({ currentPassword, newPassword }) => {
    setFailed(false);
    try {
      await change({ currentPassword, newPassword }).unwrap();
      toast.show({ tone: "success", message: t("profile.password.changed") });
      onDone();
    } catch (error) {
      const e = getApiError(error);
      if (e.fields.currentPassword) {
        setError("currentPassword", { message: key("profile.password.wrongCurrent") });
      } else if (e.fields.newPassword) {
        setError("newPassword", { message: key("setPassword.error.rejected") });
      } else {
        setFailed(true);
      }
    }
  });

  const field = (
    name: keyof Values,
    label: string,
    extra: {
      autoComplete: "current-password" | "new-password";
      textContentType: "password" | "newPassword";
    },
  ) => (
    <Field label={label} error={msg(errors[name]?.message)}>
      <Controller
        control={control}
        name={name}
        render={({ field: { value, onChange, onBlur } }) => (
          <Input
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            password
            autoCapitalize="none"
            autoCorrect={false}
            {...extra}
          />
        )}
      />
    </Field>
  );

  return (
    <View className="gap-5">
      {field("currentPassword", t("profile.password.current"), {
        autoComplete: "current-password",
        textContentType: "password",
      })}
      <PasswordRules password={watch("newPassword")} phone={me?.phone ?? ""} />
      {field("newPassword", t("profile.password.new"), {
        autoComplete: "new-password",
        textContentType: "newPassword",
      })}
      {field("confirm", t("profile.password.confirm"), {
        autoComplete: "new-password",
        textContentType: "newPassword",
      })}
      {failed ? <InlineNotice tone="danger" message={t("auth.error.network")} /> : null}
      <Button label={t("profile.save")} onPress={() => void onSubmit()} loading={isLoading} />
    </View>
  );
}
