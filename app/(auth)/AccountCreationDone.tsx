import { View, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import PrimaryButton from "@/UI/main/PrimaryButton";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

function AccountCreationDone() {
  function routeToSignIn() {
    router.push("/(auth)/sign-in");
  }
  return (
    <SafeAreaView className="flex-1 bg-[#F2F3F5] justify-center px-[17px]">
      <View className="flex flex-col gap-[32px] items-center">
        <View className="w-[127px] h-[127px] justify-center items-center">
          <Ionicons name="checkmark-circle-outline" size={64} color="#22C55E" />
        </View>
        <Text className="font-tajawal-bold text-[30px] text-[#1A1A1A]">تم إنشاء الحساب بنجاح!</Text>
        <Text className="text-[16px] font-tajawal-medium text-[#717182] text-center">
          مرحبًا بك في خطي. يمكنك الآن البدء في حجز رحلاتك!
        </Text>
        <PrimaryButton content="ابدأ الآن" handler={routeToSignIn} />
      </View>
    </SafeAreaView>
  );
}

export default AccountCreationDone;
