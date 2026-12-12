import { useIsFocused } from "@react-navigation/native";
import { router } from "expo-router";
import StudentsScreen from "@/features/students/StudentsScreen";

export default function Students() {
  const focused = useIsFocused();
  return <StudentsScreen focused={focused} onGoHome={() => router.navigate("/(root)/(tabs)")} />;
}
