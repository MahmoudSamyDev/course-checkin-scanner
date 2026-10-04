import "./global.css";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { Provider } from "react-redux";
import StartupError from "@/components/StartupError";
import { envError } from "@/config/env";
import { useRestoreSession } from "@/features/auth/useRestoreSession";
import { applyDirection } from "@/i18n";
import { setOnUnauthorized } from "@/services/apiClient";
import { store } from "@/store/store";
import { useAppSelector } from "@/store/hooks";
import { selectAuthStatus, signedOut } from "@/store/slices/auth";

// Fonts are declared in the expo-font config plugin (native side) — nothing to wait for in JS.
// The splash stays up until the session check has resolved, so a restored session never
// flashes the sign-in screen.
SplashScreen.preventAutoHideAsync();
applyDirection();

// The refresh token was rejected: tokens are already cleared, send the app to sign-in.
setOnUnauthorized(() => store.dispatch(signedOut()));

function Shell() {
  useRestoreSession();
  const status = useAppSelector(selectAuthStatus);

  useEffect(() => {
    if (status !== "unknown") SplashScreen.hideAsync();
  }, [status]);

  if (status === "unknown") return null;
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}

export default function RootLayout() {
  useEffect(() => {
    if (envError) SplashScreen.hideAsync();
  }, []);

  if (envError) return <StartupError detail={envError} />;

  return (
    <Provider store={store}>
      <Shell />
    </Provider>
  );
}
