import { useRef, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { ACTIVATION_CODE_LENGTH, normalizeActivationCode } from "@/domain/activation";
import { useFieldContext } from "./Field";

interface Props {
  value: string;
  onChange: (code: string) => void;
  invalid?: boolean;
  autoFocus?: boolean;
  disabled?: boolean;
  length?: number;
  accessibilityLabel?: string;
  testID?: string;
}

/**
 * The activation-code entry (SCN-AUTH-02): eight cells for the eye, **one** real text input
 * for everything else. A cell-per-input design (what the boilerplate's `OtpInput` was) fights
 * paste, autofill, the keyboard's backspace and — in RTL — the cursor; a single field gets all
 * of those right for free, and TalkBack sees one text field named "Activation code".
 *
 * Input is cleaned as Crockford base32 (`o`→`0`, `i`/`l`→`1`, no `u`, case and separators
 * ignored), so a code read off paper in any case, or pasted with a dash, just works.
 * The cells are laid out left-to-right in both locales: it is a Latin code.
 */
export default function CodeInput({
  value,
  onChange,
  invalid,
  autoFocus,
  disabled = false,
  length = ACTIVATION_CODE_LENGTH,
  accessibilityLabel,
  testID,
}: Props) {
  const field = useFieldContext();
  const inputRef = useRef<TextInput>(null);
  const [focused, setFocused] = useState(false);

  const hasError = invalid ?? Boolean(field?.error);
  const active = Math.min(value.length, length - 1);

  return (
    <Pressable
      onPress={() => inputRef.current?.focus()}
      disabled={disabled}
      accessible={false}
      className={disabled ? "opacity-50" : ""}
    >
      <View className="flex-row gap-1.5" style={{ direction: "ltr" }}>
        {Array.from({ length }, (_, i) => {
          const char = value[i] ?? "";
          const isActive = focused && i === active;
          const border = hasError
            ? "border-danger"
            : isActive
              ? "border-cyan"
              : "border-line-strong";
          return (
            <View
              key={i}
              importantForAccessibility="no-hide-descendants"
              accessibilityElementsHidden
              className={`h-control flex-1 items-center justify-center rounded-sm border-[1.5px] bg-sheet ${border}`}
            >
              <Text className="font-title text-heading text-ink">{char}</Text>
            </View>
          );
        })}
      </View>

      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={(text) => onChange(normalizeActivationCode(text))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        editable={!disabled}
        autoFocus={autoFocus}
        autoCapitalize="characters"
        autoCorrect={false}
        spellCheck={false}
        autoComplete="off"
        textContentType="oneTimeCode"
        keyboardType="default"
        returnKeyType="done"
        caretHidden
        accessibilityLabel={accessibilityLabel ?? field?.label}
        accessibilityHint={field?.error ?? field?.hint}
        testID={testID}
        // Invisible, but covering the cells so a tap anywhere focuses it.
        className="absolute inset-0 opacity-0"
        style={{ direction: "ltr" }}
      />
    </Pressable>
  );
}
