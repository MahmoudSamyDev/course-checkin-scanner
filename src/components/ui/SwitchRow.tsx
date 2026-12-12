import { Pressable, Switch, Text, View } from "react-native";
import { colors } from "@/theme/tokens";

interface Props {
  title: string;
  /** One line under the title: the consequence ("Uses more battery"). */
  hint?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  /** The rule under the row; off for the last row of a card. */
  divider?: boolean;
  testID?: string;
}

/**
 * An on/off preference (Settings, SCN-PRO-07). The whole 56 px row is the target, not just the
 * small native switch — one hand, a moving bus. The native `Switch` keeps the platform's look and
 * TalkBack behaviour; only its colours come from the tokens (cyan = on, line-strong = off).
 */
export default function SwitchRow({ title, hint, value, onChange, divider = true, testID }: Props) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={hint ? `${title}. ${hint}` : title}
      onPress={() => onChange(!value)}
      className={`min-h-[56px] flex-row items-center gap-3 px-4 py-2 active:bg-paper ${
        divider ? "border-b border-line" : ""
      }`}
    >
      <View className="flex-1 gap-0.5">
        <Text className="font-sans-medium text-body text-ink">{title}</Text>
        {hint ? <Text className="font-sans text-caption text-graphite">{hint}</Text> : null}
      </View>
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Switch
          value={value}
          onValueChange={onChange}
          trackColor={{ false: colors.lineStrong, true: colors.cyan }}
          thumbColor={colors.sheet}
          ios_backgroundColor={colors.lineStrong}
        />
      </View>
    </Pressable>
  );
}
