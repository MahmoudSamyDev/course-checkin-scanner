import { useState, useEffect } from "react";
import {
  View,
  Text,
  Alert,
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import TextFormInput from "@/UI/form/TextFormInput";
import PrimaryButton from "@/UI/main/PrimaryButton";
import ModalHeader from "@/UI/Modals/ModalHeader";
import {
  useGetProfileQuery,
  useUpdateProfileInfoMutation,
} from "@/api/Features/profileApis";
import { uploadImageFromUri } from "@/api/Services/mediaService";
import { getStoredAuth } from "@/api/auth/authService";

function PersonalInfo() {
  const { data: profile, isLoading: profileLoading } = useGetProfileQuery();
  const [updateProfileInfo, { isLoading: submitting }] = useUpdateProfileInfoMutation();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [gender, setGender] = useState<"male" | "female">("male");
  const [state, setState] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Fields tracked in state but not shown in UI — sent back unchanged
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");

  useEffect(() => {
    if (profile) {
      setFirstName(profile.firstName ?? "");
      setLastName(profile.lastName ?? "");
      setPhoneNumber(profile.phoneNumber ?? "");
      setGender(profile.gender ?? "male");
      setState(profile.state ?? "");
      setNationalId(profile.nationalId ?? "");
      setProfileImage(profile.profileImage ?? null);
      setAddress(profile.address ?? "");
      setCity(profile.city ?? "");
      setPostalCode(profile.postalCode ?? "");
    }
  }, [profile]);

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
      if (result.canceled || !result.assets?.[0]?.uri) return;

      setUploadingImage(true);
      const stored = await getStoredAuth();
      const uploadedUrl = await uploadImageFromUri(
        result.assets[0].uri,
        "profile",
        stored?.accessToken ?? undefined,
      );
      setProfileImage(uploadedUrl);
    } catch (error) {
      Alert.alert("فشل رفع الصورة", error instanceof Error ? error.message : "تعذر رفع الصورة");
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleSave() {
    if (!firstName.trim() || !lastName.trim()) {
      Alert.alert("بيانات مطلوبة", "يرجى إدخال الاسم الأول والأخير.");
      return;
    }

    try {
      await updateProfileInfo({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phoneNumber: phoneNumber.trim() || undefined,
        gender,
        address,
        city,
        state,
        postalCode,
        nationalId: nationalId.trim(),
        profileImage,
      }).unwrap();
      Alert.alert("تم الحفظ", "تم تحديث بياناتك بنجاح.");
    } catch (error: any) {
      const raw = error?.data?.message ?? error?.message;
      const msg = Array.isArray(raw)
        ? (raw[0] ?? "تعذر حفظ التغييرات، حاول مرة أخرى.")
        : typeof raw === "string" && raw
          ? raw
          : "تعذر حفظ التغييرات، حاول مرة أخرى.";
      Alert.alert("فشل التحديث", msg);
    }
  }

  if (profileLoading) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#0061FF" />
      </SafeAreaView>
    );
  }

  const isButtonDisabled = submitting || uploadingImage || !firstName.trim() || !lastName.trim();

  return (
    <SafeAreaView className="flex-1 bg-white">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ModalHeader title="البيانات الشخصية" />
        <ScrollView
          className="flex-1 px-[16px]"
          contentContainerStyle={{ paddingBottom: 16 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View className="flex py-[24px] gap-0">
            {/* Profile image */}
            <View className="mb-[20px]">
              <Text className="text-[14px] font-[Tajawal-Bold] text-[#1F1F1F] mb-[8px]">
                الصورة الشخصية
              </Text>
              <Pressable
                onPress={handlePickImage}
                className="overflow-hidden rounded-[16px] border border-[#E5E7EB] bg-white"
              >
                <View className="min-h-[120px] items-center justify-center bg-[#F8FAFC]">
                  {profileImage ? (
                    <Image
                      source={{ uri: profileImage }}
                      style={{ height: 120, width: "100%" }}
                      resizeMode="cover"
                    />
                  ) : (
                    <View className="items-center gap-2 py-6">
                      <Ionicons name="cloud-upload-outline" size={28} color="#0F3A5F" />
                      <Text className="text-[#1F1F1F] font-tajawal-medium">
                        اختر صورة من الجهاز
                      </Text>
                    </View>
                  )}
                </View>
                <View className="flex-row items-center justify-between px-4 py-3">
                  <Text className="text-[13px] text-[#6B7280] font-tajawal-medium">
                    {uploadingImage ? "جارٍ رفع الصورة..." : "اضغط لتغيير الصورة الشخصية"}
                  </Text>
                  {uploadingImage ? (
                    <ActivityIndicator size="small" color="#0F3A5F" />
                  ) : (
                    <Ionicons name="camera-outline" size={18} color="#0F3A5F" />
                  )}
                </View>
              </Pressable>
            </View>

            {/* First & Last name */}
            <View className="flex flex-row gap-3">
              <TextFormInput
                content={firstName}
                setContent={setFirstName}
                placeholder="أدخل اسمك الأول"
                label="الاسم الأول"
              />
              <TextFormInput
                content={lastName}
                setContent={setLastName}
                placeholder="أدخل اسمك الأخير"
                label="الاسم الأخير"
              />
            </View>

            {/* Phone */}
            <TextFormInput
              content={phoneNumber}
              setContent={setPhoneNumber}
              placeholder="+249901234567"
              label="رقم الهاتف"
              keyboardType="phone-pad"
            />

            {/* Gender */}
            <View className="mb-[20px]">
              <Text className="text-[14px] font-[Tajawal-Bold] text-[#1F1F1F] mb-[8px]">النوع</Text>
              <View className="flex-row gap-3">
                <Pressable
                  onPress={() => setGender("male")}
                  className={`flex-1 rounded-[14px] px-4 py-3 border ${
                    gender === "male"
                      ? "bg-[#0F3A5F] border-[#0F3A5F]"
                      : "bg-white border-[#E5E7EB]"
                  }`}
                >
                  <Text
                    className={`text-center font-tajawal-bold ${
                      gender === "male" ? "text-white" : "text-[#1F1F1F]"
                    }`}
                  >
                    ذكر
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setGender("female")}
                  className={`flex-1 rounded-[14px] px-4 py-3 border ${
                    gender === "female"
                      ? "bg-[#0F3A5F] border-[#0F3A5F]"
                      : "bg-white border-[#E5E7EB]"
                  }`}
                >
                  <Text
                    className={`text-center font-tajawal-bold ${
                      gender === "female" ? "text-white" : "text-[#1F1F1F]"
                    }`}
                  >
                    أنثى
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* State / Province */}
            <TextFormInput
              content={state}
              setContent={setState}
              placeholder="أدخل المقاطعة أو الولاية"
              label="الولاية / المقاطعة"
            />

            {/* National ID */}
            <TextFormInput
              content={nationalId}
              setContent={setNationalId}
              placeholder="أدخل رقم الهوية القومية"
              label="رقم الهوية القومية"
              keyboardType="number-pad"
            />
          </View>
        </ScrollView>

        <View className="p-[16px] flex flex-col gap-[12px] border-t-[1px] border-[#0000001A]">
          <PrimaryButton
            content={submitting ? "جارٍ الحفظ..." : "حفظ التغييرات"}
            handler={handleSave}
            disabled={isButtonDisabled}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default PersonalInfo;
