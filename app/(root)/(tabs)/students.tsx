import { router } from "expo-router";
import StudentsScreen from "@/features/students/StudentsScreen";

export default function Students() {
  return <StudentsScreen onGoHome={() => router.navigate("/(root)/(tabs)")} />;
}
