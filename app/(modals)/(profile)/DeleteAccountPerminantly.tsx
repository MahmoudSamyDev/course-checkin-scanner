import { useState } from 'react';
import { View, Text, Pressable, Modal, ActivityIndicator } from 'react-native';
import { Ionicons } from "@expo/vector-icons";
import useDeleteProfile from "@/api/hooks/Profile/useDeleteProfile";

function DeleteAccountPerminantly() {
  const { deleteProfile, isLoading } = useDeleteProfile();
  const [showConfirm, setShowConfirm] = useState(false);

  return (
    <>
      <View className="py-[10px] flex gap-[16px] mb-[40px]">
        <View className="flex gap-[8px]">
          <Text className="text-[#E7000B] font-tajawal-bold text-[12px]">إدارة الحساب</Text>
          <View className="rounded-[16px] border-[1px] border-[#FFC9C9] p-[16px] gap-[16px]">
            <Pressable onPress={() => setShowConfirm(true)} className="gap-[16px]">
              <View className="flex flex-row items-center gap-3 justify-between">
                <View className="rounded-[16px] bg-[#FEF2F2] p-3">
                  <Ionicons name="close-circle-outline" size={24} color="#E7000B" />
                </View>
                <View className="flex gap-[4px] flex-1">
                  <Text className="text-[#C10007] font-tajawal-bold text-[14px]">
                    حذف الحساب
                  </Text>
                  <Text className="text-[12px] text-[#E7000B] font-tajawal-medium">
                    طلب حذف الحساب نهائياً
                  </Text>
                </View>
                <Ionicons name="chevron-back" size={21} color="#717182" />
              </View>
            </Pressable>
          </View>
        </View>
      </View>

      <Modal
        visible={showConfirm}
        transparent
        animationType="fade"
        onRequestClose={() => setShowConfirm(false)}
      >
        <View className="flex-1 justify-center items-center bg-black/50 px-6">
          <View className="bg-white rounded-[24px] p-6 w-full gap-5">
            <View className="items-center gap-3">
              <View className="rounded-full bg-[#FEF2F2] p-4">
                <Ionicons name="warning-outline" size={32} color="#E7000B" />
              </View>
              <Text className="text-[#C10007] font-tajawal-bold text-[18px] text-center">
                حذف الحساب نهائياً
              </Text>
              <Text className="text-[#717182] font-tajawal-medium text-[14px] text-center leading-6">
                هل أنت متأكد من حذف حسابك؟ لن تتمكن من استعادته بعد هذه الخطوة.
              </Text>
            </View>

            <View className="flex-row gap-3">
              <Pressable
                onPress={() => setShowConfirm(false)}
                className="flex-1 rounded-[14px] border-[1px] border-[#E5E5E5] py-3 items-center"
              >
                <Text className="font-tajawal-bold text-[14px] text-[#717182]">إلغاء</Text>
              </Pressable>

              <Pressable
                onPress={async () => {
                  setShowConfirm(false);
                  await deleteProfile();
                }}
                disabled={isLoading}
                className="flex-1 rounded-[14px] bg-[#E7000B] py-3 items-center"
              >
                {isLoading ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text className="font-tajawal-bold text-[14px] text-white">حذف الحساب</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

export default DeleteAccountPerminantly;
