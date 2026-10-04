import { useState } from "react";
import { View, Text, Pressable, Image, ActivityIndicator, Alert } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { uploadImageFromUri } from "@/api/Services/mediaService";
import { getStoredAuth } from "@/api/auth/authService";

interface Props {
  label: string;
  url: string | null;
  onUrlChange: (url: string) => void;
}

function DocumentCaptureInput({ label, url, onUrlChange }: Props) {
  const [uploading, setUploading] = useState(false);

  async function handleCapture() {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("صلاحية مطلوبة", "نحتاج إذن الكاميرا لالتقاط صورة المستند.");
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.9,
    });

    if (result.canceled || !result.assets?.[0]?.uri) return;

    setUploading(true);
    try {
      const stored = await getStoredAuth();
      const uploadedUrl = await uploadImageFromUri(
        result.assets[0].uri,
        "documents",
        stored?.accessToken ?? undefined,
      );
      onUrlChange(uploadedUrl);
    } catch (error) {
      Alert.alert("فشل رفع المستند", error instanceof Error ? error.message : "تعذر رفع المستند");
    } finally {
      setUploading(false);
    }
  }

  return (
    <View className="mb-[12px]">
      <Text className="text-[14px] font-tajawal-medium text-[#1F1F1F] mb-[8px]">{label}</Text>
      <Pressable
        onPress={handleCapture}
        disabled={uploading}
        className="overflow-hidden rounded-[16px] border border-[#E5E7EB] bg-white"
      >
        <View style={{ minHeight: 100 }} className="items-center justify-center bg-[#F8FAFC]">
          {url ? (
            <Image
              source={{ uri: url }}
              style={{ height: 100, width: "100%" }}
              resizeMode="cover"
            />
          ) : (
            <View className="items-center gap-2 py-6">
              <Ionicons name="camera-outline" size={28} color="#0F3A5F" />
              <Text className="text-[#1F1F1F] font-tajawal-medium">التقط صورة المستند</Text>
            </View>
          )}
        </View>
        <View className="flex-row items-center justify-between px-4 py-3">
          <Text className="text-[13px] text-[#6B7280] font-tajawal-medium">
            {uploading ? "جارٍ الرفع..." : url ? "اضغط لإعادة الالتقاط" : "اضغط للالتقاط بالكاميرا"}
          </Text>
          {uploading ? (
            <ActivityIndicator size="small" color="#0F3A5F" />
          ) : (
            <Ionicons name={url ? "refresh-outline" : "camera"} size={18} color="#0F3A5F" />
          )}
        </View>
      </Pressable>
    </View>
  );
}

export default DocumentCaptureInput;
