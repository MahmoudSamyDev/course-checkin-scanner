import { useEffect, useState } from "react";
import { useRestoreSession } from "@/features/auth/useRestoreSession";
import { initLocale } from "@/i18n";
import { useAppSelector } from "@/store/hooks";
import { selectAuthStatus } from "@/store/slices/auth";

/**
 * Everything that must be known before the first real screen renders: the locale (so `t()` and
 * the layout direction are right) and whether a session exists (so a restored session never
 * flashes sign-in). The splash screen stays up until this is true.
 */
export function useBootstrap(): boolean {
  const [localeReady, setLocaleReady] = useState(false);

  useEffect(() => {
    initLocale()
      .catch(() => undefined) // a storage failure must not strand the app on the splash
      .finally(() => setLocaleReady(true));
  }, []);

  useRestoreSession();
  const status = useAppSelector(selectAuthStatus);

  return localeReady && status !== "unknown";
}
