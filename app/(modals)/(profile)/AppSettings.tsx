import { View, Text } from "react-native";
import { useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import ProfileNavigationTab from "@/UI/windows/Profile/ProfileNavigationTab";
import ProfileToggleTab from "@/UI/windows/Profile/ProfileToggleTab";
import ModalHeader from "@/UI/Modals/ModalHeader";
import { notificationsItems } from "@/utils/data/components";

function AppSettings() {
  const [toggleStatus, setToggleStatus] = useState<Record<string, boolean>>({
    "1": true,
    "2": true,
    "3": true,
  });

  const handleToggle = (id: string, value: boolean) => {
    setToggleStatus((prev) => ({
      ...prev,
      [id]: value,
    }));
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Header */}
      <ModalHeader title="إعدادات التطبيق" />
      <View className="p-[16px] py-[24px] flex">
        {/* Language */}
        <View className="py-[24px] flex gap-[16px]">
          <View className="flex gap-[8px]">
            <Text className="text-[#1A1A1A] font-tajawal-bold text-[12px]">اللغة</Text>
            <View className="white-card gap-[16px]">
              <ProfileNavigationTab
                key="1"
                title="العربية"
                subtitle="تغيير اللغة"
                iconName="planet-outline"
                onPress={() => {}}
              />
            </View>
          </View>
        </View>
        {/* Notifications */}
        <View className="py-[24px] flex gap-[16px]">
          <View className="flex gap-[8px]">
            <Text className="text-[#1A1A1A] font-tajawal-bold text-[12px]">الإشعارات</Text>
            <View className="white-card gap-[16px]">
              {notificationsItems.map((item) => (
                <ProfileToggleTab
                  key={item.id}
                  title={item.title}
                  subtitle={item.subtitle}
                  iconName={item.iconName}
                  value={toggleStatus[item.id] ?? false}
                  onToggle={(value) => handleToggle(item.id, value)}
                />
              ))}
            </View>
          </View>
        </View>
        {/* Appearance */}
        <View className="py-[24px] flex gap-[16px]">
          <View className="flex gap-[8px]">
            <Text className="text-[#1A1A1A] font-tajawal-bold text-[12px]">المظهر</Text>
            <View className="white-card gap-[16px]">
              <ProfileToggleTab
                key="dark_mode"
                title="الوضع الليلي"
                subtitle="تفعيل الوضع الليلي"
                iconName="moon"
                value={toggleStatus["dark_mode"] ?? false}
                onToggle={(value) => handleToggle("dark_mode", value)}
              />
            </View>
          </View>
        </View>
        <View className="bg-[#0F3A5F10] border-[1.3px] border-[#0F3A5F40] rounded-[16px] p-[16px] flex flex-row gap-[16px]">
          <Ionicons name="alert-circle" size={24} color="#0F3A5F" />
          <View className="flex flex-col gap-[4px] flex-1">
            <Text className="text-[#0F3A5F] font-tajawal-medium text-[14px] leading-[23px]">
              يتم حفظ التغييرات تلقائيًا عند تبديل أي إعداد{" "}
            </Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

export default AppSettings;
