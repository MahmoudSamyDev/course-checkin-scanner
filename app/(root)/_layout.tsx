import { Redirect, Slot } from "expo-router";
import { useAppSelector } from "@/store/hooks";
import { selectAuthStatus } from "@/store/slices/auth";

/**
 * The only auth gate. Child routes never re-check auth. The "no signal at cold start still
 * opens the app" rule lives in `useRestoreSession` (a stored session is trusted until the
 * API says otherwise).
 */
export default function RootGroupLayout() {
  const status = useAppSelector(selectAuthStatus);

  if (status === "signedOut") return <Redirect href="/(auth)/sign-in" />;
  return <Slot />;
}
