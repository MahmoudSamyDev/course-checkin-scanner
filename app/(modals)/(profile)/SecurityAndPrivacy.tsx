import { View, Text, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import SettingItem from "@/UI/windows/Profile/SettingItem";
import AllSessionsLogout from "@/UI/windows/Profile/AllSessionsLogout";
import { SettingsItem } from "@/utils/Types/elements";

const settingsData: SettingsItem[] = [
  {
    id: "phone",
    title: "تغيير رقم الهاتف",
    subtitle: "يتطلب تحقق OTP",
    icon: "phone-portrait-outline",
    route: "",
  },
  {
    id: "pin",
    title: "تغيير كلمة السر ",
    subtitle: "يتطلب تحقق OTP",
    icon: "lock-closed-outline",
    route: "/(auth)/ChangingPasswordForm",
  },
  {
    id: "sessions",
    title: "إدارة الجلسات",
    subtitle: "الأجهزة النشطة",
    icon: "desktop-outline",
    route: "",
  },
];

function SecurityAndPrivacy() {
  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Header */}
      <View className="bg-white flex-row items-center justify-between p-[16px] border-b-[1px] border-b-black/5">
        <Pressable onPress={() => router.back()}>
          <Ionicons name="chevron-forward-outline" size={24} color="#1A1A1A" />
        </Pressable>
        <Text className="text-[#1A1A1A] font-tajawal-bold text-[20px]">الأمان والخصوصية</Text>
        <View className="w-[40px]" />
      </View>
      <View className="p-[16px] flex-1 py-[24px] flex gap-[24px]">
        <View className="bg-[#10B98110] border-[1.3px] border-[#10B981] rounded-[16px] p-[16px]">
          <View className="flex flex-row gap-2">
            <View className="rounded-full w-[40px] h-[40px] bg-[#00C950] flex justify-center items-center">
              <Ionicons name="shield" size={20} color="#fff" />
            </View>
            <View className="flex-1">
              <Text className="text-[#0D542B] font-tajawal-bold text-[14px]">حسابك آمن</Text>
              <Text className="text-[#008236] font-tajawal-light text-[12px]">
                رقم الهاتف موثّق{" "}
              </Text>
            </View>
          </View>
        </View>
        {/* Options */}
        <View className="flex flex-col gap-[8px] p-[16px] bg-white rounded-[16px] border-[1px] border-black/10">
          {settingsData.map((item) => (
            <SettingItem key={item.id} item={item} />
          ))}
          <AllSessionsLogout />
        </View>

        <View className="bg-[#FEF2F2] border-[1.3px] border-[#FFC9C9] rounded-[16px] p-[16px] flex flex-row gap-[16px]">
          <Ionicons name="alert-circle" size={24} color="#E7000B" />
          <View className="flex flex-col gap-[4px] flex-1">
            <Text className="text-[#82181A] font-tajawal-bold text-[14px]">تحذير أمني </Text>
            <Text className="text-[#9F0712] font-tajawal-medium text-[14px] leading-[23px]">
              لا تشارك رمز OTP الخاص بك مع أي شخص. فريق سِكّة لن يطلب منك هذا الرمز أبدًا{" "}
            </Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

export default SecurityAndPrivacy;
