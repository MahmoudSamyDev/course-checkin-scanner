import React, { useState } from "react";
import {
  View,
  Text,
  Pressable,
  Modal,
  TextInput,
  ScrollView,
  Linking,
  Platform,
} from "react-native";
import { MaterialCommunityIcons, Ionicons } from "@expo/vector-icons";

interface RateAppModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit?: (rating: number, comment: string) => void;
}

const RateAppModal: React.FC<RateAppModalProps> = ({ visible, onClose, onSubmit }) => {
  const [rating, setRating] = useState<number>(0);
  const [comment, setComment] = useState<string>("");

  const getRatingText = (stars: number): string => {
    switch (stars) {
      case 1:
        return "ممتاز جداً 🤩";
      case 2:
        return "جيد جداً 😊";
      case 3:
        return "مقبول 🙂";
      case 4:
        return "سيء 😟";
      case 5:
        return "سيء جداً 😞";

      default:
        return "";
    }
  };

  const handleSubmit = () => {
    if (onSubmit) {
      onSubmit(rating, comment);
    }
    handleClose();
  };

  const handleClose = () => {
    setRating(0);
    setComment("");
    onClose();
  };

  const openAppStore = async () => {
    const appStoreUrl = "https://apps.apple.com/app/id1234567890"; // Replace with actual App Store ID
    try {
      await Linking.openURL(appStoreUrl);
    } catch (error) {
      console.error("Failed to open App Store:", error);
    }
  };

  const openGooglePlay = async () => {
    const googlePlayUrl = "https://play.google.com/store/apps/details?id=com.khuta.passenger";
    try {
      await Linking.openURL(googlePlayUrl);
    } catch (error) {
      console.error("Failed to open Google Play:", error);
    }
  };

  return (
    <Modal
      visible={visible}
      presentationStyle="overFullScreen"
      animationType="fade"
      transparent={true}
      onRequestClose={handleClose}
    >
      {/* Overlay */}
      <Pressable className="flex-1 bg-black/25 justify-end" onPress={handleClose}>
        {/* Modal Container */}
        <Pressable
          onPress={(e) => e.stopPropagation()}
          className="bg-white rounded-t-[28px] px-5 pt-5 pb-7.5 max-h-[90%] shadow-lg"
        >
          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Top Handle */}
            <View className="items-center mb-4">
              <View className="w-[60px] h-1.5 rounded-full bg-gray-200" />
            </View>

            {/* Close Button */}
            <View className="flex-row-reverse mb-3">
              <Pressable
                onPress={handleClose}
                className="w-10 h-10 rounded-full bg-gray-200 justify-center items-center"
              >
                <Ionicons name="close" size={24} color="#1A1A1A" />
              </Pressable>
            </View>

            {/* Icon Circle */}
            <View className="items-center mb-5">
              <View className="w-[100px] h-[100px] rounded-full bg-[#F3E8D8] justify-center items-center">
                <MaterialCommunityIcons name="star" size={56} color="#D4A017" />
              </View>
            </View>

            {/* Title */}
            <Text className="text-[22px] font-tajawal-bold text-black text-center mb-2">
              قيم تطبيق خُطى
            </Text>

            {/* Subtitle */}
            <Text className="text-base font-tajawal text-gray-500 text-center mb-6 leading-relaxed">
              رأيك مهم بالنسبة لنا ويساعدنا على التحسين
            </Text>

            {/* Stars Row */}
            <View className="flex-row-reverse justify-center gap-2 mb-4">
              {[1, 2, 3, 4, 5].map((star) => (
                <Pressable key={star} onPress={() => setRating(star)} className="p-1">
                  <MaterialCommunityIcons
                    name={star >= rating ? "star" : "star-outline"}
                    size={32}
                    color={star >= rating ? "#D4A017" : "#D1D5DB"}
                  />
                </Pressable>
              ))}
            </View>

            {/* Rating Text */}
            {rating > 0 && (
              <Text className="text-base font-tajawal-bold text-[#D4A017] text-center mb-6">
                {getRatingText(rating)}
              </Text>
            )}

            {/* Comment Label */}
            <Text className="text-sm font-tajawal-medium text-black mb-2 text-right">
              أخبرنا برأيك (اختياري)
            </Text>

            {/* Textarea */}
            <TextInput
              multiline={true}
              numberOfLines={4}
              placeholder="ما الذي أعجبك أو تود تحسينه في التطبيق؟"
              placeholderTextColor="#A0A0A0"
              value={comment}
              onChangeText={setComment}
              className="h-[90px] rounded-[16px] bg-gray-200 px-3 py-3 font-tajawal text-sm text-black mb-6"
            />

            {/* Submit Button */}
            <Pressable
              onPress={handleSubmit}
              disabled={rating === 0}
              className={`h-14 rounded-[18px] justify-center items-center mb-6 shadow-lg ${
                rating === 0 ? "bg-gray-400" : "bg-[#163E63]"
              }`}
            >
              <Text className="text-base font-tajawal-bold text-white">إرسال التقييم</Text>
            </Pressable>

            {/* Divider Line */}
            <View className="flex-row items-center mb-6">
              <View className="flex-1 h-px bg-gray-200" />
              <Text className="mx-3 text-sm font-tajawal text-gray-500">أو قيمنا في المتجر</Text>
              <View className="flex-1 h-px bg-gray-200" />
            </View>

            {/* Store Buttons Row */}
            <View className="flex-row-reverse gap-3">
              {Platform.OS === "ios" ? (
                <Pressable className="flex-1 h-12 rounded-[16px] border border-gray-200 bg-white justify-center items-center">
                  <Pressable onPress={openAppStore} className="flex-row items-center gap-1.5">
                    <MaterialCommunityIcons name="apple" size={20} color="#1A1A1A" />
                    <Text className="text-sm font-tajawal-medium text-black">App Store</Text>
                  </Pressable>
                </Pressable>
              ) : (
                <Pressable className="flex-1 h-12 rounded-[16px] border border-gray-200 bg-white justify-center items-center">
                  <Pressable onPress={openGooglePlay} className="flex-row items-center gap-1.5">
                    <MaterialCommunityIcons name="google-play" size={20} color="#1A1A1A" />
                    <Text className="text-sm font-tajawal-medium text-black">Google Play</Text>
                  </Pressable>
                </Pressable>
              )}
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

export default RateAppModal;
