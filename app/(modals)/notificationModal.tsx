import { View, ScrollView, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Header from "@/UI/windows/Home/Notifications/Header";
import Filter from "@/UI/windows/Home/Notifications/Filter";
import { customDesign } from "@/configs/customDesign";
import SingleNotification from "@/UI/windows/Home/Notifications/SingleNotification";

function NotificationModal() {
  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-1">
        <Header />
        <View className="flex gap-[24px] py-[24px] px-[16px]">
          {/* Filter */}
          <Filter />
          <Text className="font-tajawal-medium text-[14px]" style={{ color: customDesign.main }}>
            تعليم الكل كمقروء
          </Text>
        </View>
        <ScrollView
          className="flex-1 px-[16px]"
          contentContainerStyle={{ rowGap: 16 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Notifications */}
          <SingleNotification />
          <SingleNotification />
          <SingleNotification />
          <SingleNotification />
          <SingleNotification />
          <SingleNotification />
          <SingleNotification />
          <SingleNotification />
          <SingleNotification />
          <SingleNotification />
          <SingleNotification />
          <SingleNotification />
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

export default NotificationModal;
