import {
  Alert,
  Text,
  View,
  TextInput,
  ScrollView,
  StyleSheet,
  Pressable,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import PrimaryButton from "../../src/UI/main/PrimaryButton";
import { customDesign } from "@/configs/customDesign";
import { RegisterPassenger } from "@/api/auth/authService";

function SignUp() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isChecked, setIsChecked] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSignUp() {
    if (loading) {
      return;
    }

    if (!firstName.trim() || !lastName.trim() || !email.trim() || !password.trim()) {
      Alert.alert("بيانات غير مكتملة", "يرجى إدخال الاسم والبريد الإلكتروني وكلمة المرور.");
      return;
    }

    try {
      setLoading(true);

      const response = await RegisterPassenger({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim().toLowerCase(),
        password,
        role: "passenger",
      });

      if (!response.success || !response.data?.email) {
        Alert.alert("فشل إنشاء الحساب", response.error || "تعذر إنشاء الحساب، حاول مرة أخرى.");
        return;
      }

      router.push({
        pathname: "/(auth)/(OTP)/SignUpOtp",
        params: {
          email: response.data.email,
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "تعذر إنشاء الحساب، حاول مرة أخرى.";
      Alert.alert("فشل إنشاء الحساب", message);
    } finally {
      setLoading(false);
    }
  }

  const canSubmit =
    isChecked &&
    !!firstName.trim() &&
    !!lastName.trim() &&
    !!email.trim() &&
    !!password.trim() &&
    !loading;

  return (
    <SafeAreaView className="flex-1 bg-[#F2F3F5]">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <View className="flex-1 px-6">
          <ScrollView
            className="flex-1"
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View className="items-center mt-[40px] mb-[24px]">
              <View
                className="w-[100px] h-[100px] rounded-[24px] justify-center items-center"
                style={styles.logoBox}
              >
                <Ionicons name="bus" size={48} color="#FFFFFF" />
              </View>
            </View>

            <View className="items-center mb-[32px]">
              <Text className="text-[26px] text-[#1F1F1F] text-center mb-2 font-[Tajawal-Bold]">
                انشاء حساب جديد
              </Text>
              <Text className="text-[15px] text-[#6B7280] text-center leading-[22px] font-[Tajawal-Light] w-full flex-1">
                قم بانشاء حساب جديد باستخدام بريدك الإلكتروني وكلمة المرور
              </Text>
            </View>

            <View className="mb-[24px]">
              <View className="flex flex-row gap-[12px] mb-[20px]">
                {/* First and last name */}
                <View className="mb-[20px] flex-1">
                  <Text className="text-[12px] font-[Tajawal-Bold] text-[#1F1F1F] mb-[8px]">
                    الاسم الأول{" "}
                  </Text>
                  <TextInput
                    className="h-14 rounded-2xl bg-[#E5E7EB]/30 px-4 text-[15px] text-[#1F1F1F] font-tajawal-light text-left"
                    placeholder="ادخل الاسم الأول"
                    placeholderTextColor="#9CA3AF"
                    value={firstName}
                    onChangeText={setFirstName}
                    autoCapitalize="none"
                  />
                </View>
                <View className="mb-[20px] flex-1">
                  <Text className="text-[12px] font-[Tajawal-Bold] text-[#1F1F1F] mb-[8px]">
                    الاسم الثاني{" "}
                  </Text>
                  <TextInput
                    className="h-14 rounded-2xl bg-[#E5E7EB]/30 px-4 text-[15px] text-[#1F1F1F] font-tajawal-light text-left"
                    placeholder="ادخل الاسم الثاني"
                    placeholderTextColor="#9CA3AF"
                    value={lastName}
                    onChangeText={setLastName}
                    autoCapitalize="none"
                  />
                </View>
              </View>
              <View className="mb-[20px]">
                <Text className="text-[12px] font-[Tajawal-Bold] text-[#1F1F1F] mb-[8px]">
                  البريد الإلكتروني
                </Text>
                <TextInput
                  className="h-14 rounded-2xl bg-[#E5E7EB]/30 px-4 text-[15px] text-[#1F1F1F] font-tajawal-light text-left"
                  placeholder="example@email.com"
                  placeholderTextColor="#9CA3AF"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
              <View className="mb-[20px]">
                <Text className="text-[12px] font-[Tajawal-Bold] text-[#1F1F1F] mb-[8px]">
                  كلمة السر{" "}
                </Text>
                <View className="flex-row items-center h-14 rounded-2xl bg-[#E5E7EB]/30 px-4">
                  <Pressable onPress={() => setShowPassword(!showPassword)} className="ml-3">
                    <Ionicons
                      name={showPassword ? "eye" : "eye-off"}
                      size={20}
                      color={customDesign.main}
                    />
                  </Pressable>
                  <TextInput
                    className="flex-1 text-[15px] text-[#1F1F1F] font-tajawal-light"
                    placeholder="••••••••"
                    placeholderTextColor="#9CA3AF"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                  />
                </View>
              </View>
            </View>
          </ScrollView>

          <View className="items-center pb-6">
            <Pressable
              onPress={() => setIsChecked(!isChecked)}
              className="flex-row items-center mb-6 w-full gap-[12px]"
            >
              <View
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 6,
                  borderWidth: 1.5,
                  borderColor: isChecked ? customDesign.main : "#9CA3AF",
                  backgroundColor: isChecked ? customDesign.main : "transparent",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {isChecked && <Ionicons name="checkmark" size={16} color="#FFFFFF" />}
              </View>
              <Text className="text-[13px] text-[#6B7280] leading-[22px] font-[Tajawal-Medium] flex-1">
                باستخدامك للتطبيق فأنت توافق على{" "}
                <Text style={styles.textStyle} className="font-[Tajawal-Medium] text-[14px]">
                  الشروط والأحكام
                </Text>{" "}
                و{" "}
                <Text style={styles.textStyle} className="font-[Tajawal-Medium] text-[14px]">
                  سياسة الخصوصية
                </Text>
              </Text>
            </Pressable>

            <PrimaryButton
              content={loading ? "جارٍ إنشاء الحساب..." : "إنشاء حساب جديد"}
              handler={handleSignUp}
              disabled={!canSubmit}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 16,
  },
  logoBox: {
    shadowColor: customDesign.main,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 30,
    elevation: 10,
    backgroundColor: customDesign.main,
  },
  textStyle: {
    color: customDesign.main,
  },
});

export default SignUp;
