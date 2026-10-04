import { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import ModalHeader from "@/UI/Modals/ModalHeader";
import TextFormInput from "@/UI/form/TextFormInput";
import PrimaryButton from "@/UI/main/PrimaryButton";
import OtpInput from "@/UI/form/OtpInput";
import { formatTime } from "@/utils/helpers/function/authHelpers";
import { useUpdateProfileEmailMutation } from "@/api/Features/profileApis";
import { verifyEmailChangeOtp } from "@/api/auth/authService";

type Step = "enter-email" | "verify-otp";

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function ChangeEmail() {
  const [step, setStep] = useState<Step>("enter-email");
  const [newEmail, setNewEmail] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [isOtpInvalid, setIsOtpInvalid] = useState(false);
  const [otpError, setOtpError] = useState("");
  const [timer, setTimer] = useState(0);
  const [verifying, setVerifying] = useState(false);

  const [updateProfileEmail, { isLoading: sendingOtp }] = useUpdateProfileEmailMutation();

  useEffect(() => {
    if (timer <= 0) return;
    const interval = setInterval(() => setTimer((prev) => prev - 1), 1000);
    return () => clearInterval(interval);
  }, [timer]);

  async function handleSendOtp() {
    if (!isValidEmail(newEmail)) {
      Alert.alert("بريد غير صالح", "يرجى إدخال بريد إلكتروني صحيح.");
      return;
    }
    try {
      await updateProfileEmail({ newEmail: newEmail.trim() }).unwrap();
      setStep("verify-otp");
      setTimer(60);
      setOtp(["", "", "", "", "", ""]);
      setOtpError("");
      setIsOtpInvalid(false);
    } catch (error: any) {
      const raw = error?.data?.message ?? error?.message;
      const msg = Array.isArray(raw)
        ? (raw[0] ?? "تعذر إرسال رمز التحقق، حاول مرة أخرى.")
        : typeof raw === "string" && raw
          ? raw
          : "تعذر إرسال رمز التحقق، حاول مرة أخرى.";
      Alert.alert("فشل إرسال الرمز", msg);
    }
  }

  async function handleResendOtp() {
    if (sendingOtp || timer > 0) return;
    try {
      await updateProfileEmail({ newEmail: newEmail.trim() }).unwrap();
      setTimer(60);
      setOtp(["", "", "", "", "", ""]);
      setOtpError("");
      setIsOtpInvalid(false);
    } catch {
      Alert.alert("فشل إعادة الإرسال", "تعذر إرسال رمز التحقق مجدداً.");
    }
  }

  async function handleVerifyOtp() {
    const code = otp.join("");
    if (code.length < 6 || verifying) return;
    try {
      setVerifying(true);
      setOtpError("");
      await verifyEmailChangeOtp(newEmail.trim(), code);
      Alert.alert("تم التحديث", "تم تغيير بريدك الإلكتروني بنجاح.", [
        { text: "حسناً", onPress: () => router.back() },
      ]);
    } catch (error) {
      setIsOtpInvalid(true);
      setOtpError(error instanceof Error ? error.message : "الرمز غير صحيح، حاول مرة أخرى.");
      setTimeout(() => {
        setIsOtpInvalid(false);
        setOtpError("");
      }, 3000);
    } finally {
      setVerifying(false);
    }
  }

  const isCodeComplete = otp.every((d) => d !== "");
  const isBusy = sendingOtp || verifying;

  return (
    <SafeAreaView className="flex-1 bg-white">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ModalHeader title={step === "enter-email" ? "تغيير البريد الإلكتروني" : "رمز التحقق"} />

        <ScrollView
          className="flex-1 px-[16px]"
          contentContainerStyle={{ paddingBottom: 16 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {step === "enter-email" ? (
            <View className="py-[24px]">
              <Text className="text-[15px] text-[#6B7280] font-tajawal-medium mb-[24px] text-right">
                أدخل بريدك الإلكتروني الجديد وسنرسل إليه رمز التحقق
              </Text>
              <TextFormInput
                content={newEmail}
                setContent={setNewEmail}
                placeholder="example@email.com"
                label="البريد الإلكتروني الجديد"
                keyboardType="email-address"
              />
            </View>
          ) : (
            <View className="py-[24px] items-center">
              <Text className="text-[15px] text-[#6B7280] font-tajawal-medium mb-[4px] text-center">
                أدخل رمز التحقق المرسل إلى
              </Text>
              <Text className="text-[16px] text-[#1F1F1F] font-[Tajawal-Bold] mb-[32px] text-center">
                {newEmail}
              </Text>

              <View className="mb-4 w-full">
                <OtpInput
                  otp={otp}
                  setOtp={setOtp}
                  isInvalid={isOtpInvalid}
                  onClear={() => {
                    setIsOtpInvalid(false);
                    setOtpError("");
                  }}
                />
              </View>

              {isOtpInvalid && otpError ? (
                <Text className="text-[14px] text-red-500 font-tajawal-medium text-center mb-3">
                  {otpError}
                </Text>
              ) : null}

              <View className="mt-2">
                {timer > 0 ? (
                  <Text className="text-[14px] text-[#6B7280] font-tajawal-medium text-center">
                    إعادة إرسال الرمز خلال {formatTime(timer)}
                  </Text>
                ) : (
                  <TouchableOpacity onPress={handleResendOtp} disabled={isBusy}>
                    <Text className="text-[14px] text-[#1F1F1F] font-[Tajawal-Medium] text-center">
                      إعادة إرسال الرمز
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              {isBusy && (
                <ActivityIndicator size="large" color="#0F3A5F" style={{ marginTop: 16 }} />
              )}
            </View>
          )}
        </ScrollView>

        <View className="p-[16px] border-t-[1px] border-[#0000001A]">
          {step === "enter-email" ? (
            <PrimaryButton
              content={sendingOtp ? "جارٍ الإرسال..." : "إرسال رمز التحقق"}
              handler={handleSendOtp}
              disabled={isBusy || !isValidEmail(newEmail)}
            />
          ) : (
            <PrimaryButton
              content={verifying ? "جارٍ التحقق..." : "تأكيد"}
              handler={handleVerifyOtp}
              disabled={!isCodeComplete || isBusy}
            />
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default ChangeEmail;
