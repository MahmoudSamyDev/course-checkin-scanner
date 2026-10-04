import { View, Text, ActivityIndicator, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import useGetProfile from "@/api/hooks/Profile/useGetProfile";

function UserCard() {
  const { profile, isLoading, isError, error } = useGetProfile();
  if (isLoading) {
    return (
      <View className="white-card items-center justify-center h-[120px]">
        <ActivityIndicator size="large" color="#10B981" />
      </View>
    );
  }

  if (isError) {
    return (
      <View className="white-card items-center justify-center h-[120px]">
        <Text className="text-[#C10007] font-tajawal-bold text-[14px]">
          {error.message || "حدث خطأ أثناء جلب بيانات المستخدم"}
        </Text>
      </View>
    );
  }
  return (
    <View className="white-card gap-[16px]">
      <View className="flex flex-row items-center gap-3 justify-between">
        <Image source={{ uri: profile?.profileImage || undefined }} className="rounded-full bg-gray-300 w-[80px] h-[80px]" />
        <View className="flex gap-[4px] flex-1">
          <Text className="text-[#1A1A1A] font-tajawal-bold text-[18px]">{profile?.firstName} {profile?.lastName}</Text>
          <View className="flex flex-row items-center justify-between">
            <Text className="text-[12px] text-[#717182] font-tajawal-meduim">{profile?.phoneNumber}</Text>
            <View className="rounded-full bg-[#10B98110] flex flex-row gap-[4px] px-3 items-center">
              <Ionicons name="checkmark" size={16} color="#10B981" />
              <Text className="text-[12px] text-[#10B981] font-tajawal-meduim">موثّق</Text>
            </View>
          </View>
          <Text className="text-[12px] text-[#717182] font-tajawal-meduim">
            {profile?.email}
          </Text>
        </View>
      </View>
    </View>
  );
}

export default UserCard;
