import { useState } from "react";
import { View, Text, Platform, KeyboardAvoidingView, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import BackButton from "@/UI/main/BackButton";
import { router, useLocalSearchParams } from "expo-router";
import TextFormInput from "@/UI/form/TextFormInput";
import PrimaryButton from "@/UI/main/PrimaryButton";
import { Ionicons } from "@expo/vector-icons";
import { resetPassword } from "@/api/auth/authService";

function ResetPasswordForm() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { tempToken } = useLocalSearchParams<{ tempToken?: string }>();

  function handleBack() {
    router.back();
  }

  async function handleContinue() {
    if (password.length < 8) {
      setError("يجب أن تكون كلمة المرور 8 أحرف على الأقل.");
      return;
    }
    if (password !== confirmPassword) {
      setError("كلمتا المرور غير متطابقتين.");
      return;
    }
    if (typeof tempToken !== "string" || !tempToken) {
      setError("انتهت صلاحية الجلسة. يرجى المحاولة مجدداً.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      await resetPassword(tempToken, password);
      router.replace("/(auth)/ResettingPasswordDone");
    } catch (err: any) {
      const errData = err?.response?.data;
      setError(errData?.message || err?.message || "فشل إعادة تعيين كلمة المرور. حاول مرة أخرى.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-[#F2F3F5]">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView
          className="flex-1 px-6"
          contentContainerStyle={{ paddingBottom: 16 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <BackButton pressHandler={handleBack} />

          <View className="mt-6 mb-8 justify-start items-start">
            <Text className="mb-2 text-[26px] text-[#1F1F1F] font-[Tajawal-Bold]">
              إعادة تعيين كلمة المرور
            </Text>
            <Text className="mb-[6px] text-[15px] text-[#6B7280] font-[Tajawal-Regular]">
              خطوة أخيرة لاسترداد حسابك
            </Text>
          </View>

          <TextFormInput
            content={password}
            setContent={setPassword}
            placeholder="كلمة المرور"
            label="كلمة المرور"
            secureTextEntry
          />
          <TextFormInput
            content={confirmPassword}
            setContent={setConfirmPassword}
            placeholder="تأكيد كلمة المرور"
            label="تأكيد كلمة المرور"
            secureTextEntry
          />

          {!!error && (
            <Text className="text-[14px] text-red-500 mb-[12px] font-[Tajawal-Regular]">
              {error}
            </Text>
          )}

          <View
            className="rounded-[16px] items-center flex-row w-full h-[52px] gap-[6px] bg-[#0066CC10] p-[16px]"
            style={{ borderWidth: 1.27, borderColor: "#0066CC40" }}
          >
            <Ionicons name="information-circle-outline" size={20} color="#0066CC" />
            <Text className="text-[#0066CC] text-[12px] font-tajawal-light">
              يمكنك تحديث بياناتك في أي وقت من الملف الشخصي
            </Text>
          </View>
        </ScrollView>
        <View className="px-[24px] pb-[24px]">
          <PrimaryButton
            content={loading ? "جاري المعالجة..." : "متابعة"}
            handler={handleContinue}
            disabled={loading || !password || !confirmPassword}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default ResetPasswordForm;
