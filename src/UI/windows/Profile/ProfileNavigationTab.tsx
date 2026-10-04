import { Ionicons } from "@expo/vector-icons";
import { View, Text, Pressable } from "react-native";
import { customDesign } from "@/configs/customDesign";

type ProfileNavigationTabProps = {
  title: string;
  subtitle: string;
  iconName?: React.ComponentProps<typeof Ionicons>["name"];
  onPress?: () => void;
};

function ProfileNavigationTab({ title, subtitle, iconName, onPress }: ProfileNavigationTabProps) {
  return (
    <Pressable className="gap-[16px]" onPress={onPress}>
      <View className="flex flex-row items-center gap-3 justify-between">
        {iconName && (
          <View className="rounded-[16px] bg-[#0F3A5F10] p-3">
            <Ionicons name={iconName} size={24} color={customDesign.main} />
          </View>
        )}

        <View className="flex gap-[4px] flex-1">
          <Text className="text-[#1A1A1A] font-tajawal-bold text-[14px]">{title}</Text>
          <Text className="text-[12px] text-[#717182] font-tajawal-medium">{subtitle}</Text>
        </View>
        <Ionicons name="chevron-back" size={21} color="#717182" />
      </View>
    </Pressable>
  );
}

export default ProfileNavigationTab;
