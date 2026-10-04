import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import { View, Text, Pressable } from "react-native";
import { SettingsItem } from "@/utils/Types/elements";

interface SettingItemProps {
  item: SettingsItem;
  isLast?: boolean;
}

function SettingItem({ item, isLast }: SettingItemProps) {
  function routeToItemWindow() {
    router.push(item.route as Href);
  }
  return (
    <Pressable onPress={routeToItemWindow}>
      <View className="flex flex-row items-center justify-between py-[12px]">
        {/* Right icon */}
        <View className="rounded-[16px] bg-[#0066CC10] p-3">
          <Ionicons name={item.icon} size={24} color="#0066CC" />
        </View>

        {/* Text */}
        <View className="flex-1 gap-[4px] mx-[12px]">
          <Text className="text-[#1A1A1A] font-tajawal-bold text-[14px]">{item.title}</Text>

          <Text className="text-[12px] text-[#717182] font-tajawal-medium">{item.subtitle}</Text>
        </View>

        {/* Arrow */}
        <Ionicons name="chevron-back" size={20} color="#717182" />
      </View>

      <View className="h-[1px] bg-black/10" />
    </Pressable>
  );
}

export default SettingItem;
