import { View, Text, Pressable, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import ProfileNavigationTab from "@/UI/windows/Profile/ProfileNavigationTab";
import RateAppModal from "../../../src/UI/windows/Profile/RateAppModal";
import ModalHeader from "@/UI/Modals/ModalHeader";
import { helpNavigationItems, lawNavigationItems } from "@/utils/data/components";
import DeleteAccountPerminantly from "./DeleteAccountPerminantly";

function HelpAndSupport() {
  const [rateModalVisible, setRateModalVisible] = useState(false);

  function handleRateSubmit(rating: number, comment: string) {
    // Handle rating submission here
    console.log("Rating submitted:", { rating, comment });
    // You can send this data to your backend API here
  }

  return (
    <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-white">
      <ModalHeader title="الدعم والمساعدة" />
      {/* Help */}
      <ScrollView className="p-[16px] flex-1 flex" style={{ paddingBottom: 120 }}>
        <View className="flex gap-[8px]">
          <Text className="text-[#717182] font-tajawal-bold text-[12px]">المساعدة</Text>
          <View className="white-card gap-[16px]">
            {helpNavigationItems.map((item) => (
              <ProfileNavigationTab
                key={item.id}
                title={item.title}
                subtitle={item.subtitle}
                iconName={item.iconName}
                onPress={() => router.push(item.route)}
              />
            ))}
          </View>
        </View>
        {/* Law */}
        <View className="py-[10px] flex gap-[16px]">
          <View className="flex gap-[8px]">
            <Text className="text-[#717182] font-tajawal-bold text-[12px]">القوانين</Text>
            <View className="white-card gap-[16px]">
              {lawNavigationItems.map((item) => (
                <ProfileNavigationTab
                  key={item.id}
                  title={item.title}
                  subtitle={item.subtitle}
                  iconName={item.iconName}
                  onPress={() => router.push(item.route)}
                />
              ))}
            </View>
          </View>
        </View>
        {/* About */}
        <View className="py-[10px] flex gap-[16px]">
          <View className="flex gap-[8px]">
            <Text className="text-[#717182] font-tajawal-bold text-[12px]">عن التطبيق</Text>
            <View className="white-card gap-[16px]">
              <ProfileNavigationTab
                key="1"
                title="معلومات عن التطبيق"
                subtitle="الإصدار 2.1.0"
                onPress={() => {}}
              />
              <Pressable className="gap-[16px]" onPress={() => setRateModalVisible(true)}>
                <View className="flex flex-row items-center gap-3 justify-between">
                  <Ionicons name="star" size={24} color="#D4A63A" />

                  <View className="flex gap-[4px] flex-1">
                    <Text className="text-[#1A1A1A] font-tajawal-bold text-[14px]">
                      قيّم التطبيق
                    </Text>
                    <Text className="text-[12px] text-[#717182] font-tajawal-medium">
                      شاركنا رأيك في المتجر
                    </Text>
                  </View>
                </View>
              </Pressable>
            </View>
          </View>
        </View>

        {/* Delete Account */}
        <DeleteAccountPerminantly />
      </ScrollView>

      <RateAppModal
        visible={rateModalVisible}
        onClose={() => setRateModalVisible(false)}
        onSubmit={handleRateSubmit}
      />
    </SafeAreaView>
  );
}

export default HelpAndSupport;
