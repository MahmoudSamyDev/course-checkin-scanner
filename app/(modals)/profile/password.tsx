import { router } from "expo-router";
import ProfileSubScreen from "@/features/profile/ProfileSubScreen";

export default function Screen() {
  return <ProfileSubScreen which="password" onBack={() => router.back()} />;
}
