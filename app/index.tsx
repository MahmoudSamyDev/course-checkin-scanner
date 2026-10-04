import { Redirect } from "expo-router";
import { useAppSelector } from "@/store/hooks";
import { selectAuthStatus } from "@/store/slices/auth";

/** Entry route: the root layout has already resolved the session, so this only routes. */
export default function Index() {
  const status = useAppSelector(selectAuthStatus);
  return <Redirect href={status === "signedIn" ? "/(root)/(tabs)" : "/(auth)/sign-in"} />;
}
