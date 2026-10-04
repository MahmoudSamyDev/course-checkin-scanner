import { View, Text, StyleSheet, Image, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { customStyle } from "@/configs/customDesign";
import PrimaryButton from "@/UI/main/PrimaryButton";
import { Images } from "@/utils/helpers/importImages";
import { getStoredAuth } from "@/api/auth/authService";

function StartScreen() {
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    async function checkExistingSession() {
      try {
        const stored = await getStoredAuth();
        if (stored?.accessToken) {
          router.replace("/(root)/(tabs)");
          return;
        }
      } catch {}
      setChecking(false);
    }

    checkExistingSession();
  }, []);

  function handleContinue() {
    router.push("/(auth)/sign-in");
  }

  if (checking) {
    return (
      <SafeAreaView className="flex-1 bg-[#F2F3F5] items-center justify-center">
        <ActivityIndicator color="#0061FF" size="large" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-[#F2F3F5]">
      <View className="flex-1 items-center justify-center px-[24px] mt-[-40px]">
        <View
          className="w-[120px] h-[120px] rounded-[28px] items-center justify-center"
          style={styles.logoContainer}
        >
          <View>
            <Image source={Images.khutaLogo} className="w-[93px] h-[95px]" resizeMode="contain" />
          </View>
        </View>
        <Text
          className="text-[40px] mt-6 text-center font-tajawal-bold"
          style={customStyle.textColor}
        >
          خُطًى
        </Text>
        <Text className="text-[20px] font-semibold text-[#1F1F1F] mt-3 text-center font-tajawal-bold">
          نحو المسار
        </Text>
        <Text className="text-[18px] font-normal text-[#6B7280] leading-[26px] text-center mt-4 max-w-[80%] font-tajawal-light">
          منصة ذكية لحجز الرحلات بين المحطات داخل السودان بكل شفافية وأمان
        </Text>
      </View>

      <View className="px-[24px] pb-[24px]">
        <PrimaryButton content="متابعة" handler={handleContinue} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  logoContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 28,
    shadowColor: "#0E7C7B",
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.25,
    shadowRadius: 30,
    elevation: 10,
  },
});

export default StartScreen;
