import { useIsFocused } from "@react-navigation/native";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import ScanScreen from "@/features/scan/ScanScreen";

export default function Scan() {
  const focused = useIsFocused();
  return (
    <>
      {focused ? <StatusBar style="light" /> : null}
      <ScanScreen
        focused={focused}
        onGoHome={() => router.navigate("/(root)/(tabs)")}
        onOpenStudents={() => router.navigate("/(root)/(tabs)/students")}
      />
    </>
  );
}
