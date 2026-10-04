import { Text, View, StyleSheet, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { customDesign } from "@/configs/customDesign";
import { useEffect } from "react";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

function AccountSure() {
  useEffect(() => {
    const timer = setTimeout(() => {
      router.replace("/(root)/(tabs)");
    }, 1500);

    return () => clearTimeout(timer);
  }, []);

  return (
    <SafeAreaView className="flex-1 bg-[#F2F3F5] items-center justify-center">
      <View>
        <View className="items-center mt-[40px] mb-[24px]">
          <View
            className="w-[100px] h-[100px] rounded-[24px] justify-center items-center"
            style={styles.logoBox}
          >
            <Ionicons name="shield-checkmark-outline" size={60} color="#FFFFFF" />
          </View>
        </View>

        <View className="items-center mb-[32px]">
          <Text className="text-[26px] text-[#1F1F1F] text-center mb-2 font-tajawal-bold">
            جاري التحقق من الحساب...
          </Text>
          <Text className="text-[15px] text-[#6B7280] text-center leading-[22px] font-tajawal-light">
            يرجى الانتظار لحظة
          </Text>
        </View>
        <ActivityIndicator size="large" color={customDesign.main} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  logoBox: {
    shadowColor: customDesign.main,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 30,
    elevation: 10,
    backgroundColor: customDesign.main,
  },
});

export default AccountSure;
