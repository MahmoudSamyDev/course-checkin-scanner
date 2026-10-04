import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

export type ViewfinderState = "idle" | "reading" | "blocked";

interface Props {
  state?: ViewfinderState;
  /** One line under the frame: "Point the camera at the ticket's code". */
  instruction: string;
  /** Square side in px (DESIGN_SYSTEM §7.3: 240). */
  size?: number;
  /** Extra content under the instruction, e.g. the 4-second "can't read it?" hint. */
  children?: ReactNode;
}

// Full strings so Tailwind sees them. Corner marks are white; they warm up while reading and
// turn red when scanning is blocked — never the only signal, the instruction line changes too.
const CORNER_COLOUR: Record<ViewfinderState, string> = {
  idle: "border-scan-frame",
  reading: "border-safety",
  blocked: "border-danger-text-dark",
};

const CORNERS = [
  "start-0 top-0 border-t-[2.5px] border-s-[2.5px]",
  "end-0 top-0 border-t-[2.5px] border-e-[2.5px]",
  "start-0 bottom-0 border-b-[2.5px] border-s-[2.5px]",
  "end-0 bottom-0 border-b-[2.5px] border-e-[2.5px]",
] as const;

/**
 * Visual only — the camera arrives in S7. Four corner marks around a 240 px square, the rest of
 * the screen dimmed to 72 %, and one instruction. No laser line, no animation: a sweeping line
 * costs frames on a cheap phone and implies the scan is slow (DESIGN_SYSTEM §2).
 *
 * Logical corners (`start`/`end`), so the frame is correct in both directions. It sits over the
 * camera and never intercepts touches.
 */
export default function Viewfinder({ state = "idle", instruction, size = 240, children }: Props) {
  return (
    <View testID="viewfinder" pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View className="flex-1 bg-scan-chrome" />
      <View className="flex-row" style={{ height: size }}>
        <View className="flex-1 bg-scan-chrome" />
        <View style={{ width: size, height: size }}>
          {CORNERS.map((position) => (
            <View
              key={position}
              testID="viewfinder-corner"
              className={`absolute h-7 w-7 ${position} ${CORNER_COLOUR[state]}`}
            />
          ))}
        </View>
        <View className="flex-1 bg-scan-chrome" />
      </View>
      <View className="flex-1 items-center gap-3 bg-scan-chrome px-6 pt-5">
        <Text
          testID="viewfinder-instruction"
          className="text-center font-sans-medium text-body text-scan-text"
        >
          {instruction}
        </Text>
        {children}
      </View>
    </View>
  );
}
