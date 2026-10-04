/**
 * Typed mirror of `tailwind.config.js` for the few places React Native needs a raw value
 * (status bar, tab bar, ActivityIndicator, the camera overlay). Everywhere else use the
 * Tailwind classes. A test asserts this file and the config agree.
 */

export const colors = {
  paper: "#F3F5F6",
  sheet: "#FFFFFF",
  ink: "#1A2633",
  graphite: "#4A5763",
  concrete: "#8996A3",
  line: "#D3DAE0",
  lineStrong: "#AEB8C2",
  cyan: "#1C4DB8",
  cyanDeep: "#102A5C",
  cyanWash: "#E8EEFB",
  safety: "#F4B400",
  safetyPress: "#DDA300",
  overlay: "rgba(26, 38, 51, 0.45)",
} as const;

export const scanColors = {
  bg: "#0E1620",
  chrome: "rgba(14, 22, 32, 0.72)",
  frame: "#FFFFFF",
  text: "#E7ECF1",
  muted: "#9AA7B4",
} as const;

export type StatusTone = "success" | "warning" | "danger" | "neutral" | "info";

export const statusColors: Record<
  StatusTone,
  { text: string; bg: string; bgDark: string; textDark: string }
> = {
  success: { text: "#1F6B45", bg: "#E6F4EC", bgDark: "#153D2A", textDark: "#7FD4A4" },
  warning: { text: "#8A4B00", bg: "#FFF1DC", bgDark: "#4A2A00", textDark: "#F2BE72" },
  danger: { text: "#A8231B", bg: "#FCEBEA", bgDark: "#4A1210", textDark: "#F09A94" },
  neutral: { text: "#4A5763", bg: "#EBEFF2", bgDark: "#1E2A36", textDark: "#AEB8C2" },
  info: { text: "#1C4DB8", bg: "#E8EEFB", bgDark: "#132A52", textDark: "#9CBAF0" },
};

export const fonts = {
  title: "Alexandria-SemiBold",
  titleBold: "Alexandria-Bold",
  sans: "IBMPlexSansArabic-Regular",
  sansMedium: "IBMPlexSansArabic-Medium",
  sansSemibold: "IBMPlexSansArabic-SemiBold",
  sansBold: "IBMPlexSansArabic-Bold",
} as const;

export const radius = { xs: 2, sm: 6, md: 12, lg: 20 } as const;

export const sizes = {
  control: 48,
  primary: 56,
  row: 72,
  listItem: 56,
  tabBar: 64,
  screenPadding: 16,
} as const;

/** Sheet and tab-bar elevation — the only shadow in the app. */
export const sheetShadow = {
  shadowColor: colors.ink,
  shadowOffset: { width: 0, height: -2 },
  shadowOpacity: 0.1,
  shadowRadius: 16,
  elevation: 8,
} as const;
