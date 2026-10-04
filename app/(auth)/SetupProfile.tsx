import { useMemo, useState } from "react";
import {
  Alert,
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import BackButton from "@/UI/main/BackButton";
import TextFormInput from "@/UI/form/TextFormInput";
import PrimaryButton from "@/UI/main/PrimaryButton";
import { Ionicons } from "@expo/vector-icons";
import { AxiosError } from "axios";
import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";
import * as ImagePicker from "expo-image-picker";
import { uploadImageFromUri } from "@/api/Services/mediaService";
import { setupProfile } from "@/api/auth/authService";
import type { Error_TP } from "@/utils/Types/generalUsage";

function SetupProfile() {
  const { tempToken } = useLocalSearchParams<{ tempToken?: string }>();
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState<"male" | "female">("male");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [profileImage, setProfileImage] = useState(
    "https://api.example.com/images/avatars/male-default.jpg",
  );
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const selectedGenderLabel = useMemo(() => (gender === "male" ? "ذكر" : "أنثى"), [gender]);

  const openDatePicker = () => setShowDatePicker(true);

  const handleDateChange = (_event: DateTimePickerEvent, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (!selectedDate) return;

    const year = selectedDate.getFullYear();
    const month = String(selectedDate.getMonth() + 1).padStart(2, "0");
    const day = String(selectedDate.getDate()).padStart(2, "0");
    setDateOfBirth(`${year}-${month}-${day}`);
  };

  async function handlePickImage() {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("صلاحية مطلوبة", "نحتاج إذن الوصول للصور لاختيار الصورة الشخصية.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        quality: 0.85,
      });
      // console.log("Selected image URI:", result.assets?.[0].uri);
      // console.log("tempToken present:", !!tempToken);
      if (result.canceled || !result.assets?.[0]?.uri) return;

      setUploadingImage(true);
      console.log("[handlePickImage] Starting upload with token:", tempToken ? "YES" : "NO");
      const uploadedUrl = await uploadImageFromUri(
        result.assets[0].uri,
        "profile",
        typeof tempToken === "string" ? tempToken : undefined,
      );
      console.log("[handlePickImage] Upload successful:", uploadedUrl);
      setProfileImage(uploadedUrl);
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "تعذر رفع الصورة";
      console.error("[handlePickImage] Upload failed:", errorMsg);
      Alert.alert("فشل رفع الصورة", errorMsg);
    } finally {
      setUploadingImage(false);
    }
  }

  function handleBack() {
    router.back();
  }

  async function handleContinue() {
    if (typeof tempToken !== "string" || !tempToken) {
      Alert.alert("تعذر المتابعة", "لم يتم العثور على رمز التحقق المؤقت.");
      return;
    }

    if (!dateOfBirth || !phoneNumber.trim() || !profileImage) {
      Alert.alert("بيانات غير مكتملة", "يرجى استكمال جميع الحقول المطلوبة.");
      return;
    }

    try {
      setSubmitting(true);

      const response = await setupProfile(tempToken, {
        role: "passenger",
        dateOfBirth,
        gender,
        phoneNumber: phoneNumber.trim(),
        profileImage,
      });

      if (!response.success) {
        throw new Error(response.message || "تعذر استكمال الملف الشخصي.");
      }

      router.replace("/(root)/(tabs)");
    } catch (error) {
      const axiosError = error as AxiosError<Error_TP>;
      const backendMessage =
        axiosError.response?.data?.message ||
        axiosError.response?.data?.error?.issues?.[0]?.message ||
        axiosError.message ||
        "تعذر استكمال الملف الشخصي، حاول مرة أخرى.";

      console.log(`Error is: ${backendMessage}`);
      Alert.alert("فشل استكمال الملف الشخصي", backendMessage);
    } finally {
      setSubmitting(false);
    }
  }

  const isFormComplete = !!dateOfBirth && !!phoneNumber.trim();
  const isButtonDisabled = submitting || uploadingImage || !isFormComplete;

  return (
    <SafeAreaView className="flex-1 bg-[#F2F3F5]">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <View className="px-6 pt-2">
          <BackButton pressHandler={handleBack} />
        </View>

        <ScrollView
          className="flex-1 px-6"
          contentContainerStyle={{ paddingBottom: 24 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View className="mt-6 mb-8 items-start">
            <Text className="mb-2 text-[26px] text-[#1F1F1F] font-[Tajawal-Bold]">
              استكمال الملف الشخصي
            </Text>
            <Text className="mb-[6px] text-[15px] text-[#6B7280] font-[Tajawal-Regular]">
              أدخل بياناتك الأساسية للمتابعة
            </Text>
          </View>

          <View className="mb-4">
            <Text className="mb-2 text-[14px] text-[#1F1F1F] font-tajawal-bold">تاريخ الميلاد</Text>
            <Pressable
              onPress={openDatePicker}
              className="rounded-[14px] border border-[#E5E7EB] bg-white px-4 py-4"
            >
              <Text
                className={`${dateOfBirth ? "text-[#1F1F1F]" : "text-[#9CA3AF]"} font-tajawal-medium`}
              >
                {dateOfBirth || "1995-06-15"}
              </Text>
            </Pressable>
            {showDatePicker && (
              <DateTimePicker
                value={dateOfBirth ? new Date(dateOfBirth) : new Date("1995-06-15")}
                mode="date"
                display="default"
                onChange={handleDateChange}
                maximumDate={new Date()}
              />
            )}
          </View>

          <View className="mb-4">
            <Text className="mb-2 text-[14px] text-[#1F1F1F] font-tajawal-bold">النوع</Text>
            <View className="flex-row gap-3">
              <Pressable
                onPress={() => setGender("male")}
                className={`flex-1 rounded-[14px] px-4 py-3 border ${gender === "male" ? "bg-[#0F3A5F] border-[#0F3A5F]" : "bg-white border-[#E5E7EB]"}`}
              >
                <Text
                  className={`text-center font-tajawal-bold ${gender === "male" ? "text-white" : "text-[#1F1F1F]"}`}
                >
                  ذكر
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setGender("female")}
                className={`flex-1 rounded-[14px] px-4 py-3 border ${gender === "female" ? "bg-[#0F3A5F] border-[#0F3A5F]" : "bg-white border-[#E5E7EB]"}`}
              >
                <Text
                  className={`text-center font-tajawal-bold ${gender === "female" ? "text-white" : "text-[#1F1F1F]"}`}
                >
                  أنثى
                </Text>
              </Pressable>
            </View>
          </View>

          <TextFormInput
            content={phoneNumber}
            setContent={setPhoneNumber}
            placeholder="+201001234567"
            label="رقم الهاتف"
            keyboardType="phone-pad"
          />

          <View className="mb-4">
            <Text className="mb-2 text-[14px] text-[#1F1F1F] font-tajawal-bold">
              الصورة الشخصية
            </Text>
            <Pressable
              onPress={handlePickImage}
              className="overflow-hidden rounded-[16px] border border-[#E5E7EB] bg-white"
            >
              <View className="min-h-[140px] items-center justify-center bg-[#F8FAFC]">
                {profileImage ? (
                  <Image
                    source={{ uri: profileImage }}
                    className="h-[140px] w-full"
                    resizeMode="cover"
                  />
                ) : (
                  <View className="items-center gap-2 py-8">
                    <Ionicons name="cloud-upload-outline" size={28} color="#0F3A5F" />
                    <Text className="text-[#1F1F1F] font-tajawal-medium">اختر صورة من الجهاز</Text>
                  </View>
                )}
              </View>

              <View className="flex-row items-center justify-between px-4 py-3">
                <Text className="text-[13px] text-[#6B7280] font-tajawal-medium">
                  {uploadingImage ? "جارٍ رفع الصورة..." : "اضغط لاختيار صورة شخصية"}
                </Text>
                {uploadingImage ? (
                  <ActivityIndicator size="small" color="#0F3A5F" />
                ) : (
                  <Ionicons name="camera-outline" size={18} color="#0F3A5F" />
                )}
              </View>
            </Pressable>
          </View>

          <View
            className="mt-2 rounded-[16px] items-center flex-row w-full gap-[6px] bg-[#0066CC10] p-[16px]"
            style={{ borderWidth: 1.27, borderColor: "#0066CC40" }}
          >
            <Ionicons name="information-circle-outline" size={20} color="#0066CC" />
            <Text className="flex-1 text-[#0066CC] text-[12px] font-tajawal-light">
              يمكنك تعديل هذه البيانات لاحقًا من الملف الشخصي. {selectedGenderLabel}
            </Text>
          </View>
        </ScrollView>

        <View className="px-[24px] pb-[24px]">
          <PrimaryButton
            content={submitting ? "جارٍ الحفظ..." : "متابعة"}
            handler={handleContinue}
            disabled={isButtonDisabled}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default SetupProfile;
