import { Redirect, Slot } from "expo-router";
import { useQueueSync } from "@/features/queue/useQueueSync";
import { useGetMeQuery } from "@/features/auth/api";
import { useAppSelector } from "@/store/hooks";
import { selectAuthStatus } from "@/store/slices/auth";

/**
 * The only auth gate. Child routes never re-check auth.
 *
 * A stored session is trusted immediately (the app opens with no signal — SCN-AUTH-05), and
 * `GET /assistant/me` runs in the background to confirm it. A network failure changes nothing;
 * a 401 after refresh, `ASSISTANT_INACTIVE` or `DEVICE_REVOKED` is handled by the API client,
 * which ends the session and sends the app back to sign-in with the reason.
 */
export default function RootGroupLayout() {
  const status = useAppSelector(selectAuthStatus);
  useQueueSync();
  useGetMeQuery(undefined, { skip: status !== "signedIn" });

  if (status === "signedOut") return <Redirect href="/(auth)/sign-in" />;
  return <Slot />;
}
