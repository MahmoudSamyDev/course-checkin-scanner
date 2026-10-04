import { useState } from "react";
import { View, Text, Pressable, Image, ScrollView, ActivityIndicator, Alert } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { uploadImageFromUri } from "@/api/Services/mediaService";
import { getStoredAuth } from "@/api/auth/authService";

interface Props {
  label: string;
  urls: string[];
  onUrlsChange: (urls: string[]) => void;
}

function UploadFile({ label, urls, onUrlsChange }: Props) {
  const [uploading, setUploading] = useState(false);

  async function handlePick() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("صلاحية مطلوبة", "نحتاج إذن الوصول للصور لاختيار صور المركبة.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      quality: 0.85,
    });

    if (result.canceled || !result.assets?.length) return;

    setUploading(true);
    try {
      const stored = await getStoredAuth();
      const uploadedUrls = await Promise.all(
        result.assets.map((asset) =>
          uploadImageFromUri(asset.uri, "vehicles", stored?.accessToken ?? undefined),
        ),
      );
      onUrlsChange([...urls, ...uploadedUrls]);
    } catch (error) {
      Alert.alert("فشل رفع الصورة", error instanceof Error ? error.message : "تعذر رفع الصور");
    } finally {
      setUploading(false);
    }
  }

  function removeUrl(index: number) {
    onUrlsChange(urls.filter((_, i) => i !== index));
  }

  return (
    <View className="mb-[20px]">
      <Text className="text-[14px] font-tajawal-medium text-[#1F1F1F] mb-[8px]">{label}</Text>

      {urls.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-[8px]"
          contentContainerStyle={{ gap: 8 }}
        >
          {urls.map((url, i) => (
            <View key={i} className="relative">
              <Image
                source={{ uri: url }}
                style={{ width: 80, height: 80, borderRadius: 8 }}
                resizeMode="cover"
              />
              <Pressable
                onPress={() => removeUrl(i)}
                style={{
                  position: "absolute",
                  top: -6,
                  right: -6,
                  backgroundColor: "#FF3B30",
                  borderRadius: 10,
                  width: 20,
                  height: 20,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Ionicons name="close" size={11} color="white" />
              </Pressable>
            </View>
          ))}
        </ScrollView>
      )}

      <Pressable
        onPress={handlePick}
        disabled={uploading}
        className="white-card flex flex-row gap-3 justify-center items-center"
      >
        {uploading ? (
          <ActivityIndicator size="small" color="#0F3A5F" />
        ) : (
          <View style={{ transform: [{ rotate: "-90deg" }] }}>
            <Ionicons name="log-out-outline" size={24} color="#717182" />
          </View>
        )}
        <Text className="text-[16px] font-tajawal-medium text-[#717182]">
          {uploading ? "جارٍ الرفع..." : "اضغط لاختيار صور"}
        </Text>
      </Pressable>
    </View>
  );
}

export default UploadFile;
