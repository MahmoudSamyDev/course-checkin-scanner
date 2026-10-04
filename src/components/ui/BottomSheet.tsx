import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  Keyboard,
  Modal,
  PanResponder,
  Pressable,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { t } from "@/i18n";
import { sheetShadow } from "@/theme/tokens";

interface Props {
  visible: boolean;
  onClose: () => void;
  /** Spoken as the sheet's heading when it opens. */
  title?: string;
  children: ReactNode;
  /** Lifts the sheet above the keyboard (the student sheet has a search; forms have fields). */
  avoidKeyboard?: boolean;
  testID?: string;
}

const IN_MS = 220;
const OUT_MS = 160;
const DISMISS_DISTANCE = 100;
const DISMISS_VELOCITY = 0.8;

/** Swipe-to-dismiss decision: far enough, or fast enough, downwards. Pure, so it is tested. */
export function shouldDismissOnSwipe(dy: number, vy: number): boolean {
  return dy > DISMISS_DISTANCE || (dy > 20 && vy > DISMISS_VELOCITY);
}

/**
 * The one sheet primitive: verdicts, the student sheet, the door picker, confirmations.
 * `Modal` + core `Animated` (no extra native module): slides in 220 ms ease-out, out 160 ms;
 * with reduced motion it only fades, ≤ 100 ms. Swipe the handle down, tap the backdrop or press
 * the system back to close. Respects the bottom safe area; optionally rides above the keyboard.
 */
export default function BottomSheet({
  visible,
  onClose,
  title,
  children,
  avoidKeyboard = false,
  testID,
}: Props) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const [mounted, setMounted] = useState(visible);
  const [keyboard, setKeyboard] = useState(0);

  const windowHeight = Dimensions.get("window").height;
  const translateY = useRef(new Animated.Value(windowHeight)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      translateY.setValue(reduceMotion ? 0 : windowHeight);
      fade.setValue(0);
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: 0,
          duration: reduceMotion ? 0 : IN_MS,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(fade, {
          toValue: 1,
          duration: reduceMotion ? 100 : IN_MS,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (mounted) {
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: reduceMotion ? 0 : windowHeight,
          duration: reduceMotion ? 0 : OUT_MS,
          useNativeDriver: true,
        }),
        Animated.timing(fade, {
          toValue: 0,
          duration: reduceMotion ? 100 : OUT_MS,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) setMounted(false);
      });
    }
    // `mounted` is deliberately not a dependency: it is the result of this effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, reduceMotion]);

  useEffect(() => {
    if (!avoidKeyboard) return;
    const show = Keyboard.addListener("keyboardDidShow", (e) =>
      setKeyboard(e.endCoordinates.height),
    );
    const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboard(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, [avoidKeyboard]);

  const close = useCallback(() => onClose(), [onClose]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dy) > 4,
        onPanResponderMove: (_e, g) => {
          if (g.dy > 0 && !reduceMotion) translateY.setValue(g.dy);
        },
        onPanResponderRelease: (_e, g) => {
          if (shouldDismissOnSwipe(g.dy, g.vy)) {
            close();
          } else {
            Animated.timing(translateY, {
              toValue: 0,
              duration: reduceMotion ? 0 : 120,
              useNativeDriver: true,
            }).start();
          }
        },
      }),
    [close, reduceMotion, translateY],
  );

  if (!mounted) return null;

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={close}
      testID={testID}
    >
      <View className="flex-1 justify-end">
        <Animated.View
          pointerEvents="box-none"
          style={{ opacity: fade, position: "absolute", top: 0, bottom: 0, start: 0, end: 0 }}
        >
          <Pressable
            testID="sheet-backdrop"
            accessibilityRole="button"
            accessibilityLabel={t("common.close")}
            onPress={close}
            className="flex-1 bg-overlay"
          />
        </Animated.View>

        <Animated.View
          accessibilityViewIsModal
          style={[
            {
              transform: [{ translateY }],
              paddingBottom: insets.bottom + 16,
              marginBottom: keyboard,
            },
            sheetShadow,
          ]}
          className="max-h-[85%] rounded-t-lg bg-sheet"
        >
          <View {...pan.panHandlers} className="items-center px-4 pb-2 pt-3">
            <View className="h-1 w-9 rounded-full bg-line-strong" />
            {title ? (
              <Text
                accessibilityRole="header"
                className="mt-3 self-start font-title text-heading text-ink"
              >
                {title}
              </Text>
            ) : null}
          </View>
          <View className="px-4">{children}</View>
        </Animated.View>
      </View>
    </Modal>
  );
}
