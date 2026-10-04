/* eslint-disable @typescript-eslint/no-require-imports */
import { Redirect } from "expo-router";

type PanelModule = typeof import("@/features/dev/DevPanel");

/**
 * Dev-only mock control panel (SMK-03). In a release build `__DEV__` is false, the `require`
 * below is folded away with the whole panel and the mock behind it, and the route redirects.
 */
export default function DevPanelRoute() {
  if (!__DEV__) return <Redirect href="/" />;

  const { DevPanel } = require("@/features/dev/DevPanel") as PanelModule;
  return <DevPanel />;
}
