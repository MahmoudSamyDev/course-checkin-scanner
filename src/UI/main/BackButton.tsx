import { View, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";

function BackButton({ pressHandler }: { pressHandler: () => void }) {
  return (
    <View className="mt-2 items-start">
      <TouchableOpacity onPress={pressHandler}>
        <Ionicons name="chevron-forward-outline" size={20} color="#1A1A1A" />
      </TouchableOpacity>
    </View>
  );
}

export default BackButton;
