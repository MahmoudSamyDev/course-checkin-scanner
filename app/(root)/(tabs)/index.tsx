import { router } from "expo-router";
import DevLinks from "@/features/dev/DevLinks";
import HomeScreen from "@/features/home/HomeScreen";

export default function Home() {
  return (
    <>
      <HomeScreen
        onStartScan={() => router.push("/(root)/(tabs)/scan")}
        onOpenStudents={() => router.navigate("/(root)/(tabs)/students")}
        onOpenReport={() => router.push("/(modals)/sync-report")}
        onTitleLongPress={() => router.push("/dev-panel")}
      />
      <DevLinks />
    </>
  );
}
