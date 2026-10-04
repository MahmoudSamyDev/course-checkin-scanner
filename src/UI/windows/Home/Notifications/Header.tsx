import { View, Text } from "react-native";
import { router } from "expo-router";
import ModalBackButton from "@/UI/main/ModalBackButton";

function Header() {
  return (
    <View className="flex flex-col gap-[16px] border-b-black/10 border-b-[1px] p-[16px]">
      <View className="flex-row items-center shadow-md">
        <ModalBackButton onClose={() => router.back()} />
        <View className="flex-1 flex flex-row justify-center items-center">
          <Text className="text-[#1A1A1A] font-tajawal-bold text-[18px]">الإشعارات</Text>
        </View>
      </View>
    </View>
  );
}

export default Header;
