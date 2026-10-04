import { View, Text, Pressable, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

function NoNetwork() {
  const handleTryAgain = () => {
    console.log("Trying to reconnect...");
  };

  const handleOfflineMode = () => {
    router.push("/(root)/(tabs)");
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F2F3F5]">
      <View className="flex-1 items-center justify-center px-6">
        <View className="w-[120px] h-[120px] rounded-full items-center justify-center mb-8 bg-[#E5E7EB]">
          <Ionicons name="wifi-outline" size={56} color="#6B7280" />
        </View>

        <Text className="text-[20px] text-center mb-3 text-[#1F1F1F] font-tajawal-bold">
          لا يوجد اتصال بالانترنت
        </Text>

        <Text
          className="text-[15px] leading-[22px] text-center mb-8 text-[#6B7280] max-w-[80%]"
          style={[styles.regularFont]}
        >
          تأكد من الاتصال وحاول مرة أخرى
        </Text>

        <Pressable
          className="w-full h-14 rounded-[18px] items-center justify-center mb-4"
          style={styles.primaryButton}
          onPress={handleTryAgain}
        >
          <Text className="text-[16px] text-center text-white font-tajawal-bold">
            حاول مرة أخرى
          </Text>
        </Pressable>

        <Pressable
          className="items-center justify-center font-tajawal-bold"
          onPress={handleOfflineMode}
        >
          <Text className="text-[15px] text-center text-[#6B7280]" style={styles.mediumFont}>
            الدخول بدون إنترنت
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  /* Fonts */
  boldFont: {
    fontFamily: "Tajawal-Bold",
  },
  regularFont: {
    fontFamily: "Tajawal-Regular",
  },
  mediumFont: {
    fontFamily: "Tajawal-Medium",
  },

  /* Primary Green + Shadow */
  primaryButton: {
    backgroundColor: "#0E7C7B",
    shadowColor: "#0E7C7B",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 30,
    elevation: 10,
  },
});

export default NoNetwork;
