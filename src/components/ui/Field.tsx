import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import { Text, View } from "react-native";

interface FieldContextValue {
  label: string;
  hint?: string;
  error?: string;
}

const FieldContext = createContext<FieldContextValue | null>(null);

/** Lets an `Input`/`CodeInput` inside a `Field` pick up its accessible name and error. */
export function useFieldContext(): FieldContextValue | null {
  return useContext(FieldContext);
}

interface Props {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
}

/**
 * A labelled form row: label above, control, then the error (or the hint) below. The label is
 * always visible — never a placeholder standing in for one. The error is announced politely and
 * is never colour alone: square marker + words.
 */
export default function Field({ label, hint, error, required, children }: Props) {
  return (
    <FieldContext.Provider value={{ label, hint, error }}>
      <View className="gap-1.5">
        <Text className="font-sans-medium text-label text-ink" importantForAccessibility="no">
          {label}
          {required ? " *" : ""}
        </Text>
        {children}
        {error ? (
          <View
            accessible
            accessibilityLiveRegion="polite"
            accessibilityRole="alert"
            className="flex-row items-start gap-2"
          >
            <View className="mt-1.5 h-1.5 w-1.5 bg-danger" />
            <Text className="flex-1 font-sans text-caption text-danger">{error}</Text>
          </View>
        ) : hint ? (
          <Text className="font-sans text-caption text-graphite">{hint}</Text>
        ) : null}
      </View>
    </FieldContext.Provider>
  );
}
