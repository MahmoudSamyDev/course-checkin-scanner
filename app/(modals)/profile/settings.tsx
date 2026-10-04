import { router } from "expo-router";
import ProfileSubScreen from "@/features/profile/ProfileSubScreen";

export default function Screen() {
  return <ProfileSubScreen which="settings" onBack={() => router.back()} />;
}
