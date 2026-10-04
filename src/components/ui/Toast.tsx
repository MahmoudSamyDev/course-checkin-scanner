import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import { Animated, PanResponder, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useReducedMotion } from "@/hooks/useReducedMotion";

export type ToastTone = "success" | "error" | "info";

interface ToastOptions {
  tone: ToastTone;
  message: string;
}

interface ToastApi {
  show: (options: ToastOptions) => void;
  dismiss: () => void;
}

const ToastContext = createContext<ToastApi | null>(null);

export const TOAST_MS = 4000;
const SWIPE_DISMISS = 60;

const box: Record<ToastTone, string> = {
  success: "bg-success-bg border-success",
  error: "bg-danger-bg border-danger",
  info: "bg-info-bg border-info",
};
const marker: Record<ToastTone, string> = {
  success: "bg-success",
  error: "bg-danger",
  info: "bg-info",
};
const text: Record<ToastTone, string> = {
  success: "text-success",
  error: "text-danger",
  info: "text-info",
};

export function useToast(): ToastApi {
  const api = useContext(ToastContext);
  if (!api) throw new Error("useToast must be used inside <ToastProvider>");
  return api;
}

/**
 * One toast at a time, top of the screen below the safe area, gone after 4 s or on a sideways
 * swipe. A newer toast replaces an older one. Announced politely (SRS SCN-GEN-07: every
 * state-changing action gives feedback, and the confirmation repeats the verb).
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const [toast, setToast] = useState<(ToastOptions & { id: number }) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const counter = useRef(0);
  const opacity = useRef(new Animated.Value(0)).current;
  const translateX = useRef(new Animated.Value(0)).current;

  const clearTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  const dismiss = useCallback(() => {
    clearTimer();
    Animated.timing(opacity, {
      toValue: 0,
      duration: reduceMotion ? 100 : 160,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) setToast(null);
    });
  }, [opacity, reduceMotion]);

  const show = useCallback(
    (options: ToastOptions) => {
      clearTimer();
      counter.current += 1;
      setToast({ ...options, id: counter.current });
      translateX.setValue(0);
      opacity.setValue(0);
      Animated.timing(opacity, {
        toValue: 1,
        duration: reduceMotion ? 100 : 160,
        useNativeDriver: true,
      }).start();
      timer.current = setTimeout(dismiss, TOAST_MS);
    },
    [dismiss, opacity, reduceMotion, translateX],
  );

  useEffect(() => clearTimer, []);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 8,
        onPanResponderMove: (_e, g) => translateX.setValue(g.dx),
        onPanResponderRelease: (_e, g) => {
          if (Math.abs(g.dx) > SWIPE_DISMISS) dismiss();
          else
            Animated.timing(translateX, {
              toValue: 0,
              duration: 120,
              useNativeDriver: true,
            }).start();
        },
      }),
    [dismiss, translateX],
  );

  const api = useMemo(() => ({ show, dismiss }), [show, dismiss]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      {toast ? (
        <View
          pointerEvents="box-none"
          style={{ position: "absolute", top: insets.top + 8, start: 16, end: 16 }}
        >
          <Animated.View
            {...pan.panHandlers}
            testID="toast"
            accessible
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            accessibilityLabel={toast.message}
            style={{ opacity, transform: [{ translateX }] }}
            className={`flex-row items-start gap-2 rounded-sm border p-3 ${box[toast.tone]}`}
          >
            <View className={`mt-1.5 h-1.5 w-1.5 ${marker[toast.tone]}`} />
            <Text className={`flex-1 font-sans-medium text-body ${text[toast.tone]}`}>
              {toast.message}
            </Text>
          </Animated.View>
        </View>
      ) : null}
    </ToastContext.Provider>
  );
}
