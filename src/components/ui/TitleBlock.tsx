import { Text, View } from "react-native";

export interface TitleBlockCell {
  label: string;
  value: string;
  /** Codes, times and numbers stay left-to-right in an RTL layout. */
  ltr?: boolean;
}

interface Props {
  title: string;
  subtitle?: string;
  /** 2–4 labelled cells under the heading, divided by rules (the drawing sheet's title block). */
  cells: TitleBlockCell[];
}

/**
 * The signature of Home (DESIGN_SYSTEM §1/§7.1): a framed block of labelled cells, like the
 * corner of a drawing sheet. Facts, not decoration — the course, the session, the meeting, the
 * room and the time, in the order a person looks for them.
 */
export default function TitleBlock({ title, subtitle, cells }: Props) {
  return (
    <View
      testID="title-block"
      className="overflow-hidden rounded-md border-[1.5px] border-line-strong bg-sheet"
    >
      <View className="gap-0.5 border-b border-line px-3 py-3">
        <Text accessibilityRole="header" className="font-title text-heading text-ink">
          {title}
        </Text>
        {subtitle ? <Text className="font-sans text-caption text-graphite">{subtitle}</Text> : null}
      </View>
      <View className="flex-row">
        {cells.map((cell, i) => (
          <View
            key={cell.label}
            accessible
            accessibilityLabel={`${cell.label}: ${cell.value}`}
            className={`flex-1 gap-0.5 px-3 py-2 ${i > 0 ? "border-s border-line" : ""}`}
          >
            <Text className="font-sans-medium text-label text-graphite">{cell.label}</Text>
            <Text
              className="font-sans-semibold text-body text-ink"
              style={cell.ltr ? { writingDirection: "ltr", textAlign: "left" } : undefined}
            >
              {cell.value}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
