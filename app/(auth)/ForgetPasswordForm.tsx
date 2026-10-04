import { Text, View, ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useState } from "react";
import PrimaryButton from "../../src/UI/main/PrimaryButton";
import { customDesign } from "@/configs/customDesign";
import TextFormInput from "@/UI/form/TextFormInput";
import { Ionicons } from "@expo/vector-icons";
import { sentOtpToEmail } from "@/api/auth/authService";

function ForgetPasswordForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleForgetPassword() {
    if (!email.trim()) {
      setError("يرجى إدخال البريد الإلكتروني.");
      return;
    }
    try {
      setLoading(true);
      setError("");
      await sentOtpToEmail(email.trim());
      router.push({
        pathname: "/(auth)/(OTP)/ForgetPasswordOtp",
        params: { email: email.trim() },
      });
    } catch (err: any) {
      const errData = err?.response?.data;
      setError(errData?.message || err?.message || "فشل إرسال رمز التحقق. حاول مرة أخرى.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-[#F2F3F5]">
      <View className="flex-1 px-6">
        <ScrollView
          className="flex-1"
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View className="items-center mt-[40px] mb-[24px]">
            <View
              className="w-[100px] h-[100px] rounded-full justify-center items-center"
              style={styles.logoBox}
            >
              <Ionicons name="lock-closed-outline" size={40} color={customDesign.main} />
            </View>
          </View>

          <View className="items-center mb-[32px]">
            <Text className="text-[26px] text-[#1F1F1F] text-center mb-2 font-[Tajawal-Bold]">
              نسيت رمز الدخول؟{" "}
            </Text>
            <Text className="text-[15px] text-[#717182] text-center leading-[22px] font-[Tajawal-Light] w-full flex-1">
              لا تقلق، سنساعدك على استعادة حسابك{" "}
            </Text>
          </View>

          <View>
            <TextFormInput
              content={email}
              setContent={setEmail}
              placeholder="example@email.com"
              label="البريد الإلكتروني"
            />
          </View>

          {!!error && (
            <Text className="text-[14px] text-red-500 text-center mb-[12px] font-[Tajawal-Regular]">
              {error}
            </Text>
          )}

          <View
            className="rounded-[16px] items-center flex-row w-full h-[52px] gap-[6px] bg-[#0066CC10] p-[16px]"
            style={{ borderWidth: 1.27, borderColor: "#0066CC40" }}
          >
            <Ionicons name="information-circle-outline" size={20} color="#0066CC" />
            <Text className="text-[#0066CC] text-[12px] font-tajawal-light">
              سنرسل لك رمز تحقق للتأكد من هويتك
            </Text>
          </View>
        </ScrollView>
        <PrimaryButton
          content={loading ? "جاري الإرسال..." : "إرسال رمز التحقق"}
          handler={handleForgetPassword}
          disabled={loading}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 16,
  },
  logoBox: {
    backgroundColor: customDesign.lightBlue,
  },
  textStyle: {
    color: customDesign.main,
  },
});

export default ForgetPasswordForm;
