import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { formatTime } from "@/utils/helpers/function/authHelpers";
import { customDesign } from "@/configs/customDesign";
import { router, useLocalSearchParams } from "expo-router";
import BackButton from "@/UI/main/BackButton";
import OtpInput from "@/UI/form/OtpInput";
import { verifyOtpForPasswordReset, sentOtpToEmail } from "@/api/auth/authService";
import type { VerifyOtpBody_TP, VerifyOtpResponse_TP } from "@/utils/Types/authTP";

function ForgetPasswordOtp() {
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [isOtpCorrect, setIsOtpCorrect] = useState<boolean | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [timer, setTimer] = useState(18);
  const [loading, setLoading] = useState<boolean>(false);
  const { email } = useLocalSearchParams<{ email?: string }>();

  useEffect(() => {
    if (timer > 0) {
      const interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [timer]);

  function handleBack() {
    router.push("/(auth)/ForgetPasswordForm");
  }

  // Using shared `OtpInput` component for inputs and paste/backspace behavior

  function runAction(action: () => Promise<void>) {
    return (async () => {
      if (loading) return;
      try {
        setLoading(true);
        setErrorMessage("");
        await action();
      } catch (error) {
        setIsOtpCorrect(false);
        setErrorMessage(error instanceof Error ? error.message : "حدث خطأ، حاول مرة أخرى.");
        setTimeout(() => setIsOtpCorrect(null), 3000);
      } finally {
        setLoading(false);
      }
    })();
  }

  function handleResendCode() {
    runAction(async () => {
      setOtp(["", "", "", "", "", ""]);
      setIsOtpCorrect(null);
      setErrorMessage("");
      setTimer(18);
      if (typeof email === "string" && email) {
        await sentOtpToEmail(email);
      }
    });
  }

  const isCodeComplete = otp.every((digit) => digit !== "");

  async function handleVerifyOtp() {
    if (!isCodeComplete || loading || typeof email !== "string" || !email) return;

    const payload: VerifyOtpBody_TP = {
      email,
      otp: otp.join(""),
      purpose: "reset_password",
    };

    await runAction(async () => {
      const response = (await verifyOtpForPasswordReset(
        payload,
      )) as unknown as VerifyOtpResponse_TP;

      if (!response?.success || !response?.data?.tempToken) {
        throw new Error(response?.message || "فشل التحقق من الرمز.");
      }

      setIsOtpCorrect(true);

      router.replace({
        pathname: "/(auth)/ResetPasswordForm",
        params: {
          email,
          tempToken: response.data.tempToken,
        },
      });
    });
  }

  return (
    <SafeAreaView className="flex-1 bg-[#F2F3F5]">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <View className="flex-1 px-6">
          <View className="mt-2 items-start">
            <BackButton pressHandler={handleBack} />
          </View>

          <View className="mt-6 mb-8">
            <Text className="mb-2 text-center text-[26px] text-[#1F1F1F] font-[Tajawal-Bold]">
              استعادة كلمة المرور
            </Text>
            <Text className="mb-[6px] text-center text-[15px] text-[#6B7280] font-[Tajawal-Regular]">
              أدخل رمز التحقق المرسل إلى
            </Text>
            <Text className="text-center text-[16px] text-[#1F1F1F] font-[Tajawal-Medium]">
              {typeof email === "string" && email ? email : "example@email.com"}
            </Text>
          </View>

          <View className="mb-10 items-center">
            <View className="mb-4">
              <OtpInput
                otp={otp}
                setOtp={(newOtp) => setOtp(newOtp)}
                isInvalid={isOtpCorrect === false}
                onClear={() => {
                  setIsOtpCorrect(null);
                  setErrorMessage("");
                }}
              />
            </View>
            {isOtpCorrect === false && (
              <Text className="text-center text-[14px] text-[red] font-[Tajawal-Regular]">
                {errorMessage || "الرمز غير صحيح, حاول مرة اخري"}
              </Text>
            )}

            {timer > 0 ? (
              <Text className="text-center text-[14px] text-[#6B7280] font-[Tajawal-Regular]">
                إعادة إرسال الرمز خلال {formatTime(timer)}
              </Text>
            ) : (
              <TouchableOpacity onPress={handleResendCode}>
                <Text className="text-center text-[14px] text-[#1F1F1F] font-[Tajawal-Medium]">
                  اعادة ارسال الرمز
                </Text>
              </TouchableOpacity>
            )}
            {loading && <ActivityIndicator size="large" color={customDesign.main} />}
          </View>

          <View className="flex-1 justify-end pb-10">
            <TouchableOpacity
              className="h-14 w-full items-center justify-center rounded-2xl shadow-black/15 shadow-[0px_2px_4px_-2px_rgba(0,0,0,0.1),0px_4px_6px_-1px_rgba(0,0,0,0.1)]"
              style={{
                elevation: 8,
                backgroundColor: isCodeComplete ? customDesign.main : "#E5E7EB",
              }}
              disabled={!isCodeComplete || loading || typeof email !== "string" || !email}
              onPress={handleVerifyOtp}
            >
              <Text
                className={`text-[16px] font-[Tajawal-Bold] ${
                  isCodeComplete && !loading ? "text-white" : "text-[#9CA3AF]"
                }`}
              >
                {loading ? "جاري التحقق..." : "تأكيد"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default ForgetPasswordOtp;
