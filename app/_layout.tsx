import "./global.css";
import { Stack } from "expo-router";
import type { ErrorBoundaryProps } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { Provider } from "react-redux";
import ErrorScreen from "@/components/ui/ErrorScreen";
import { ToastProvider } from "@/components/ui/Toast";
import StartupError from "@/components/ui/StartupError";
import { envError } from "@/config/env";
import { useBootstrap } from "@/hooks/useBootstrap";
import { handleSessionEnded } from "@/features/auth/sessionEnded";
import { setOnSessionEnded } from "@/services/apiClient";
import { clearTokens } from "@/services/tokenStore";
import { loadQueue, saveQueue } from "@/services/queueStore";
import { queueLoaded } from "@/store/slices/queue";
import { store } from "@/store/store";
import { signedOut } from "@/store/slices/auth";

// Fonts are declared in the expo-font config plugin (native side) — nothing to wait for in JS.
// The splash stays up until the locale and the session check have resolved.
SplashScreen.preventAutoHideAsync();

// The server ended the session (expired refresh, deactivated, device revoked). Tokens are
// already cleared by the API client; this drops the caches and sends the app to sign-in.
setOnSessionEnded((reason) => handleSessionEnded(store.dispatch, reason));

// The queue (4 fields per scan, no student data) survives restarts and is saved on every change.
void loadQueue().then((entries) => store.dispatch(queueLoaded(entries)));
let savedQueue = store.getState().queue.entries;
store.subscribe(() => {
  const next = store.getState().queue.entries;
  if (next !== savedQueue) {
    savedQueue = next;
    void saveQueue(next);
  }
});

/** SCN-GEN-10: an unrecoverable render error shows a branded screen, never a red box. */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <ErrorScreen
      onRetry={() => void retry()}
      onSignOut={async () => {
        await clearTokens().catch(() => undefined);
        store.dispatch(signedOut());
        void retry();
      }}
    />
  );
}

function Shell() {
  const ready = useBootstrap();

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;
  return (
    <ToastProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }} />
    </ToastProvider>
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
