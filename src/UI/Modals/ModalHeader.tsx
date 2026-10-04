import { View, Text, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";

interface Props {
  title: string;
}
function ModalHeader({ title }: Props) {
  return (
    <View className="bg-white flex-row items-center justify-between p-[16px]  border-b-[1px] border-b-black/5">
      <Pressable onPress={() => router.back()}>
        <Ionicons name="chevron-forward-outline" size={24} color="#1A1A1A" />
      </Pressable>
      <Text className="text-[#1A1A1A] font-tajawal-bold text-[20px]">{title}</Text>
      <View className="w-[40px]" />
    </View>
  );
}

export default ModalHeader;
