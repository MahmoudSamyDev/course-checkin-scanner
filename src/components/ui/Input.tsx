import { useState } from "react";
import type { Ref } from "react";
import { Text, TextInput, View } from "react-native";
import type { TextInputProps } from "react-native";
import { t } from "@/i18n";
import { colors } from "@/theme/tokens";
import { useFieldContext } from "./Field";
import IconButton from "./IconButton";

interface Props extends Pick<
  TextInputProps,
  | "value"
  | "onChangeText"
  | "onBlur"
  | "onSubmitEditing"
  | "placeholder"
  | "keyboardType"
  | "returnKeyType"
  | "autoComplete"
  | "textContentType"
  | "autoCapitalize"
  | "autoCorrect"
  | "maxLength"
  | "editable"
  | "blurOnSubmit"
  | "testID"
> {
  /** Password field: hides the text and shows a show/hide toggle (SCN-AUTH-13). */
  password?: boolean;
  /** A fixed leading cell, e.g. the phone's `+20`. */
  prefix?: string;
  /** Latin content (phone numbers, codes) stays left-to-right even in an RTL layout. */
  ltr?: boolean;
  invalid?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  inputRef?: Ref<TextInput>;
}

/**
 * 48 px, 16 px text (no iOS zoom), 1.5 px `line-strong` border → `cyan` on focus →
 * `danger` when invalid. Inside a `Field` it takes its accessible name from the label.
 */
export default function Input({
  password = false,
  prefix,
  ltr = false,
  invalid,
  disabled = false,
  accessibilityLabel,
  inputRef,
  ...rest
}: Props) {
  const field = useFieldContext();
  const [focused, setFocused] = useState(false);
  const [shown, setShown] = useState(false);

  const hasError = invalid ?? Boolean(field?.error);
  const border = hasError ? "border-danger" : focused ? "border-cyan" : "border-line-strong";

  return (
    <View
      className={`h-control flex-row items-center overflow-hidden rounded-sm border-[1.5px] bg-sheet ${border} ${
        disabled ? "opacity-50" : ""
      }`}
    >
      {prefix ? (
        <View className="h-full justify-center border-e border-line bg-paper px-3">
          <Text className="font-sans-medium text-input text-graphite" style={{ direction: "ltr" }}>
            {prefix}
          </Text>
        </View>
      ) : null}

      <TextInput
        ref={inputRef}
        {...rest}
        editable={!disabled && rest.editable !== false}
        secureTextEntry={password && !shown}
        accessibilityLabel={accessibilityLabel ?? field?.label}
        accessibilityHint={field?.error ?? field?.hint}
        placeholderTextColor={colors.concrete}
        onFocus={() => setFocused(true)}
        onBlur={(e) => {
          setFocused(false);
          rest.onBlur?.(e);
        }}
        className="h-full flex-1 px-3 font-sans text-input text-ink"
        style={ltr ? { writingDirection: "ltr", textAlign: "left" } : undefined}
        textAlignVertical="center"
      />

      {password ? (
        <IconButton
          icon={shown ? "eye-off-outline" : "eye-outline"}
          accessibilityLabel={shown ? t("auth.password.hide") : t("auth.password.show")}
          onPress={() => setShown((s) => !s)}
          selected={shown}
        />
      ) : null}
    </View>
  );
}
