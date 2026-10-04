import { Ionicons } from "@expo/vector-icons";
import { View, Text } from "react-native";

function SingleNotification() {
  return (
    <View className="p-[16px] border-b border-black/10">
      <View className="flex flex-row gap-2">
        <Ionicons name="notifications" size={20} color="#0F3A5F" />
        <View className="flex-1 flex flex-row justify-between">
          <View className="flex flex-col gap-[6px]">
            <Text className="text-[#717182] font-tajawal-bold text-[14px]">إشعار جديد</Text>
            <Text className="text-[#717182] font-tajawal-medium text-[12px]">
              هذا نص تجريبي لمحتوى الإشعار — استبدله ببيانات حقيقية
            </Text>
          </View>
          <Ionicons name="chevron-back" size={20} color="#717182" />
        </View>
      </View>
    </View>
  );
}

export default SingleNotification;
