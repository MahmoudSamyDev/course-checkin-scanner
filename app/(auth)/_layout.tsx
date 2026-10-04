import { Redirect, Stack } from "expo-router";
import { useAppSelector } from "@/store/hooks";
import { selectAuthStatus } from "@/store/slices/auth";

/** Auth routes. A valid session never sees them: it goes straight to the tabs (SRS §3.2). */
export default function AuthLayout() {
  const status = useAppSelector(selectAuthStatus);
  if (status === "signedIn") return <Redirect href="/(root)/(tabs)" />;

  return <Stack screenOptions={{ headerShown: false }} />;
}
