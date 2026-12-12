import { Redirect } from "expo-router";
import type { ReactNode } from "react";
import { useAppSelector } from "@/store/hooks";
import { selectAuthStatus } from "@/store/slices/auth";

/**
 * For routes outside the `(root)` group — the `(modals)` screens. `(root)/_layout` is the auth
 * gate for the tabs, but a modal sits *above* it in the stack, and `(root)`'s redirect only runs
 * when it is focused again. So when the session ends (signed out, deactivated, device revoked)
 * while a profile screen is open, this sends that screen to sign-in at once, and a deep link to
 * a modal without a session never renders it.
 */
export default function SignedInOnly({ children }: { children: ReactNode }) {
  const status = useAppSelector(selectAuthStatus);
  if (status === "signedOut") return <Redirect href="/(auth)/sign-in" />;
  if (status !== "signedIn") return null;
  return children;
}
