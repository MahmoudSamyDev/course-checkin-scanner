import { Pressable, Text } from "react-native";

interface Props {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** Roster attendance filters carry their count: "Not yet 5". */
  count?: number;
  testID?: string;
}

/** A filter. Selected = filled `cyan-wash` + `cyan` border + weight, not colour alone. */
export default function Chip({ label, selected, onPress, count, testID }: Props) {
  const text = count === undefined ? label : `${label} ${count}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={text}
      accessibilityState={{ selected }}
      onPress={onPress}
      testID={testID}
      className={`h-control items-center justify-center rounded-sm border-[1.5px] px-3 ${
        selected ? "border-cyan bg-cyan-wash" : "border-line-strong bg-sheet"
      }`}
    >
      <Text
        className={`text-label ${selected ? "font-sans-bold text-cyan" : "font-sans-medium text-ink"}`}
      >
        {text}
      </Text>
    </Pressable>
  );
}
