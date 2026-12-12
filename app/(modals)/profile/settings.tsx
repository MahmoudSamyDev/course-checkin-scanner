import { router } from "expo-router";
import SignedInOnly from "@/features/auth/SignedInOnly";
import ProfileSubScreen from "@/features/profile/ProfileSubScreen";

export default function Screen() {
  return (
    <SignedInOnly>
      <ProfileSubScreen which="settings" onBack={() => router.back()} />
    </SignedInOnly>
  );
}
