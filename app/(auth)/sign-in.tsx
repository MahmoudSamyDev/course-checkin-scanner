import {
  Alert,
  Text,
  Pressable,
  View,
  ScrollView,
  StyleSheet,
  Image,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useState } from "react";
import { Images } from "@/utils/helpers/importImages";
import PrimaryButton from "../../src/UI/main/PrimaryButton";
import { customDesign, customStyle } from "@/configs/customDesign";
import TextFormInput from "@/UI/form/TextFormInput";
import { Ionicons } from "@expo/vector-icons";
import { loginPassenger, saveStoredAuth } from "@/api/auth/authService";

function SignIn() {
  // const [authMethod, setAuthMethod] = useState<"email" | "phone">("email");
  const [email, setEmail] = useState("");
  // const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const canLogin = !loading && email.trim().length > 0 && password.trim().length > 0;
  // !loading && authMethod === "email" && email.trim().length > 0 && password.trim().length > 0;

  function handleForgotPassword() {
    router.push("/(auth)/ForgetPasswordForm");
  }

  async function handleLogin() {
    if (loading) {
      return;
    }

    // if (authMethod !== "email") {
    //   Alert.alert("طريقة غير مدعومة", "تسجيل الدخول برقم الهاتف غير مفعّل حالياً.");
    //   return;
    // }

    if (!email.trim() || !password.trim()) {
      Alert.alert("بيانات غير مكتملة", "يرجى إدخال البريد الإلكتروني وكلمة المرور.");
      return;
    }

    try {
      setLoading(true);

      const response = await loginPassenger({
        email: email.trim().toLowerCase(),
        password,
      });

      if (!response.success) {
        if (response.emailNotVerified) {
          router.push({
            pathname: "/(auth)/(OTP)/LoginVerifyOtp",
            params: { email: email.trim().toLowerCase() },
          } as any);
          return;
        }
        Alert.alert("فشل تسجيل الدخول", response.error || "تعذر تسجيل الدخول، حاول مرة أخرى.");
        return;
      }

      if (!response.data) {
        Alert.alert("فشل تسجيل الدخول", "لم يتم استلام بيانات صحيحة من الخادم.");
        return;
      }

      if (response.data.tempToken) {
        router.replace({
          pathname: "/(auth)/SetupProfile",
          params: { tempToken: response.data.tempToken },
        } as any);
        return;
      }

      if (!response.data.accessToken || !response.data.refreshToken) {
        Alert.alert("فشل تسجيل الدخول", "لم يتم استلام رموز التحقق من الخادم.");
        return;
      }

      if (!response.data.user) {
        Alert.alert("فشل تسجيل الدخول", "لم يتم استلام بيانات المستخدم من الخادم.");
        return;
      }

      await saveStoredAuth({
        accessToken: response.data.accessToken,
        refreshToken: response.data.refreshToken,
        user: {
          email: response.data.user.email,
          firstName: response.data.user.firstName,
          lastName: response.data.user.lastName,
        },
      });

      router.replace("/(auth)/accountSure" as any);
    } catch (error) {
      const message = error instanceof Error ? error.message : "تعذر تسجيل الدخول، حاول مرة أخرى.";
      Alert.alert("فشل تسجيل الدخول", message);
    } finally {
      setLoading(false);
    }
  }
  function handleSignUp() {
    router.push("/(auth)/sign-up");
  }

  return (
    <SafeAreaView className="flex-1 bg-[#F2F3F5]">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View className="items-center mt-[40px] mb-[24px]">
            <View
              className="w-[120px] h-[120px] rounded-[28px] items-center justify-center"
              style={styles.logoContainer}
            >
              <View>
                <Image
                  source={Images.khutaLogo}
                  className="w-[93px] h-[95px]"
                  resizeMode="contain"
                />
              </View>
            </View>
          </View>

          <View className="items-center">
            <Text className="text-[26px] text-[#1F1F1F] text-center mb-2 font-tajawal-bold">
              تسجيل الدخول
            </Text>
            <Text className="text-[15px] text-[#6B7280] text-center leading-[22px] font-tajawal-light">
              قم بتسجيل الدخول باستخدام بريدك الإلكتروني وكلمة المرور
            </Text>
          </View>
          <View>
            {/* <View className="flex-row bg-[#FFFFFF] rounded-[16px] p-[4px] my-[16px] border border-[#E5E7EB]">
              <Pressable
                onPress={() => setAuthMethod("email")}
                className={`flex-1 py-[12px] rounded-[12px] items-center ${authMethod === "email" ? "bg-[#0F3A5F]" : ""}`}
              >
                <Text
                  className={`font-tajawal-bold text-[14px] ${authMethod === "email" ? "text-white" : "text-[#6B7280]"}`}
                >
                  البريد الإلكتروني
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setAuthMethod("phone")}
                className={`flex-1 py-[12px] rounded-[12px] items-center ${authMethod === "phone" ? "bg-[#0F3A5F]" : ""}`}
              >
                <Text
                  className={`font-tajawal-bold text-[14px] ${authMethod === "phone" ? "text-white" : "text-[#6B7280]"}`}
                >
                  رقم الهاتف
                </Text>
              </Pressable>
            </View> */}

            {/* {authMethod === "email" ? (
            <TextFormInput
              content={email}
              setContent={setEmail}
              placeholder="example@email.com"
              label="البريد الإلكتروني"
              keyboardType="email-address"
            />
          ) : (
            <TextFormInput
              content={phone}
              setContent={setPhone}
              placeholder="0123456789"
              label="رقم الهاتف"
              keyboardType="phone-pad"
            />
          )} */}
            <TextFormInput
              content={email}
              setContent={setEmail}
              placeholder="example@email.com"
              label="البريد الإلكتروني"
              keyboardType="email-address"
            />
            <TextFormInput
              content={password}
              setContent={setPassword}
              placeholder="••••••••"
              label="كلمة المرور"
              secureTextEntry
            />
            <Pressable onPress={handleForgotPassword} className="mb-[24px] items-start">
              <Text style={customStyle.textColor} className="text-[14px] font-tajawal-bold">
                نسيت كلمة المرور؟
              </Text>
            </Pressable>
          </View>

          <View
            className="items-center mb-[32px] p-[16px] rounded-[16px] flex gap-[8px] flex-row"
            style={styles.securityCard}
          >
            <View>
              <View
                style={{ backgroundColor: customDesign.lightBlue }}
                className="w-[40px] h-[40px] rounded-full flex items-center justify-center"
              >
                <Ionicons name="shield-checkmark-outline" size={20} color={customDesign.main} />
              </View>
            </View>
            <Text
              style={customStyle.textColor}
              className="flex-1 text-[14px] text-[#1F1F1F] font-tajawal-light"
            >
              بياناتك محمية ومشفرة بالكامل
            </Text>
          </View>

          <View className="items-center">
            <PrimaryButton
              content={loading ? "جارٍ تسجيل الدخول..." : "تسجيل الدخول"}
              handler={handleLogin}
              disabled={!canLogin}
            />

            <Pressable className="mb-[24px]" onPress={handleSignUp}>
              <Text className="text-[12px] items-center font-tajawal-light text-[#6B7280]">
                ليس لديك حساب؟{" "}
                <Text style={customStyle.textColor} className="text-[#0E7C7B] font-tajawal-bold">
                  إنشاء حساب
                </Text>
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  logoContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 28,
    shadowColor: customDesign.main,
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.25,
    shadowRadius: 30,
    elevation: 10,
  },
  securityCard: {
    backgroundColor: customDesign.slightBlue,
  },
});

export default SignIn;
