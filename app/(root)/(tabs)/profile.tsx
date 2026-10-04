import { ScrollView, View, Text, Pressable, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import UserCard from "@/UI/windows/Profile/UserCard";
import ProfileNavigations from "@/UI/windows/Profile/ProfileNavigations";
import { router } from "expo-router";
import { logoutWithRefresh } from "@/api/auth/authService";
import { useState } from "react";

function Profile() {
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  async function signOutHanlder() {
    setIsLoggingOut(true);
    try {
      const res = await logoutWithRefresh(false);
      if (res.success) {
        setIsLoggingOut(false);
        router.replace("/(auth)/sign-in");
      } else {
        setIsLoggingOut(false);
        Alert.alert("فشل تسجيل الخروج", res.error || "تعذر تسجيل الخروج، حاول مرة أخرى.");
      }
    } catch {
      setIsLoggingOut(false);
      Alert.alert("فشل تسجيل الخروج", "تعذر تسجيل الخروج، حاول مرة أخرى.");
    }
  }
  return (
    <SafeAreaView edges={["top"]} className="bg-white flex-1">
      {/* Header */}
      <View className="flex flex-col gap-[16px] py-[16px] px-[24px]">
        <View className="flex flex-row justify-center items-center">
          <Text className="text-[#1A1A1A] font-tajawal-bold text-[20px]">الملف الشخصي</Text>
        </View>
      </View>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, rowGap: 16 }}
        className="flex-1 bg-gray-100 flex flex-col gap-[16px]"
      >
        <UserCard />
        <ProfileNavigations />
        <Pressable
          onPress={signOutHanlder}
          className={`py-[12px] px-[16px] rounded-[8px] border border-[#C10007] mt-[24px] ${isLoggingOut ? "opacity-50" : "opacity-100"}`}
          disabled={isLoggingOut}
        >
          <Text className="text-[#C10007]  text-center font-tajawal-bold text-[14px]">
            تسجيل الخروج
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

export default Profile;
