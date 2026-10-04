import { Ionicons } from "@expo/vector-icons";
import { View, Text, Pressable, Switch } from "react-native";
import { customDesign } from "@/configs/customDesign";

type ProfileToggleTabProps = {
  title: string;
  subtitle: string;
  iconName?: React.ComponentProps<typeof Ionicons>["name"];
  value: boolean;
  onToggle: (value: boolean) => void;
};

function ProfileToggleTab({ title, subtitle, iconName, value, onToggle }: ProfileToggleTabProps) {
  const handleToggle = () => onToggle(!value);

  return (
    <Pressable className="gap-[16px]" onPress={handleToggle}>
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
        <Switch
          value={value}
          onValueChange={onToggle}
          trackColor={{ false: "#D1D5DB", true: "#0F3A5F66" }}
          thumbColor={value ? customDesign.main : "#F9FAFB"}
        />
      </View>
    </Pressable>
  );
}

export default ProfileToggleTab;
