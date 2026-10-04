import { View, Text, Pressable, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { logoutFromAllSessions } from "@/api/auth/authService";
import { router } from "expo-router";
import { useState } from "react";

function AllSessionsLogout() {
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  async function signOutHanlder() {
    setIsLoggingOut(true);
    try {
      const res = await logoutFromAllSessions();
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
    <Pressable
      onPress={signOutHanlder}
      className={`${isLoggingOut ? "opacity-50" : "opacity-100"}`}
      disabled={isLoggingOut}
    >
      <View className="flex flex-row items-center justify-between py-[12px]">
        {/* Right icon */}
        <View className="rounded-[16px] bg-[#FEF2F2] p-3">
          <Ionicons name="log-out-outline" size={24} color="#E7000B" />
        </View>

        {/* Text */}
        <View className="flex-1 gap-[4px] mx-[12px]">
          <Text className="text-[#C10007] font-tajawal-bold text-[14px]">
            تسجيل الخروج من كل الأجهزة
          </Text>
          <Text className="text-[12px] text-[#E7000B] font-tajawal-medium">
            ستحتاج لتسجيل الدخول مجددًا
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

export default AllSessionsLogout;
