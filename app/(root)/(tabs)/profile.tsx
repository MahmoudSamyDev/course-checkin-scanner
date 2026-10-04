import { router } from "expo-router";
import DevLinks from "@/features/dev/DevLinks";
import ProfileScreen from "@/features/profile/ProfileScreen";

export default function Profile() {
  return (
    <>
      <ProfileScreen onOpen={(w) => router.push(`/(modals)/profile/${w}`)} />
      <DevLinks />
    </>
  );
}
