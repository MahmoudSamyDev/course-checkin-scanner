import { ScrollView, View, Text, Image, Pressable, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, type Href } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { customDesign } from "@/configs/customDesign";
import useGetProfile from "@/api/hooks/Profile/useGetProfile";

type QuickAction = {
  id: string;
  title: string;
  subtitle: string;
  iconName: ComponentProps<typeof Ionicons>["name"];
  route: Href;
};

const quickActions: QuickAction[] = [
  {
    id: "personal-info",
    title: "البيانات الشخصية",
    subtitle: "تعديل الاسم والصورة والمعلومات",
    iconName: "person-outline",
    route: "/(modals)/(profile)/PersonalInfo",
  },
  {
    id: "change-email",
    title: "البريد الإلكتروني",
    subtitle: "تغيير بريدك الإلكتروني",
    iconName: "mail-outline",
    route: "/(modals)/(profile)/ChangeEmail",
  },
  {
    id: "security",
    title: "الأمان والخصوصية",
    subtitle: "كلمة المرور وإدارة الجلسات",
    iconName: "shield-checkmark-outline",
    route: "/(modals)/(profile)/SecurityAndPrivacy",
  },
  {
    id: "profile",
    title: "الملف الشخصي",
    subtitle: "عرض كل بيانات حسابك",
    iconName: "id-card-outline",
    route: "/(root)/(tabs)/profile",
  },
];

function Home() {
  const { profile, isLoading } = useGetProfile();

  const fullName = [profile?.firstName, profile?.lastName].filter(Boolean).join(" ");

  return (
    <SafeAreaView edges={["top"]} className="bg-[#F6F6F6] flex-1">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, rowGap: 16, paddingBottom: 60 }}
        className="flex-1"
      >
        {/* Hero — logged-in state */}
        <View
          className="rounded-[20px] p-[20px] gap-[16px]"
          style={{ backgroundColor: customDesign.main }}
        >
          <View className="flex flex-row items-center gap-[12px]">
            {profile?.profileImage ? (
              <Image
                source={{ uri: profile.profileImage }}
                className="w-[56px] h-[56px] rounded-full bg-white/20"
              />
            ) : (
              <View className="w-[56px] h-[56px] rounded-full bg-white/20 items-center justify-center">
                <Ionicons name="person" size={26} color="#FFFFFF" />
              </View>
            )}
            <View className="flex-1 gap-[2px]">
              <Text className="text-white/70 font-tajawal-medium text-[13px]">مرحباً بعودتك</Text>
              {isLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" className="self-start" />
              ) : (
                <Text className="text-white font-tajawal-bold text-[18px]">
                  {fullName || profile?.email || "مستخدم التطبيق"}
                </Text>
              )}
            </View>
            <Pressable
              onPress={() => router.push("/(modals)/notificationModal")}
              className="w-[40px] h-[40px] rounded-full bg-white/10 items-center justify-center"
            >
              <Ionicons name="notifications-outline" size={20} color="#FFFFFF" />
            </Pressable>
          </View>

          <View className="flex flex-row items-center gap-[8px] bg-white/10 rounded-[12px] px-[12px] py-[10px]">
            <View className="w-[8px] h-[8px] rounded-full bg-[#10B981]" />
            <Text className="text-white font-tajawal-medium text-[13px] flex-1">
              أنت مسجّل الدخول الآن — الجلسة نشطة
            </Text>
            <Ionicons name="checkmark-circle" size={18} color="#10B981" />
          </View>
        </View>

        {/* Account snapshot */}
        <View className="white-card gap-[12px]">
          <Text className="text-[#1A1A1A] font-tajawal-bold text-[14px]">ملخص الحساب</Text>
          <View className="flex flex-row items-center gap-[8px]">
            <Ionicons name="mail-outline" size={16} color={customDesign.darkGrey} />
            <Text className="text-[#717182] font-tajawal-medium text-[13px]">
              {profile?.email || "—"}
            </Text>
          </View>
          <View className="flex flex-row items-center gap-[8px]">
            <Ionicons name="call-outline" size={16} color={customDesign.darkGrey} />
            <Text className="text-[#717182] font-tajawal-medium text-[13px]">
              {profile?.phoneNumber || "—"}
            </Text>
          </View>
        </View>

        {/* Quick actions */}
        <View className="gap-[8px]">
          <Text className="text-[#1A1A1A] font-tajawal-bold text-[14px]">إجراءات سريعة</Text>
          <View className="white-card gap-[16px]">
            {quickActions.map((action) => (
              <Pressable
                key={action.id}
                onPress={() => router.push(action.route)}
                className="flex flex-row items-center gap-[12px]"
              >
                <View
                  className="rounded-[12px] p-[10px]"
                  style={{ backgroundColor: customDesign.slightBlue }}
                >
                  <Ionicons name={action.iconName} size={20} color={customDesign.main} />
                </View>
                <View className="flex-1 gap-[2px]">
                  <Text className="text-[#1A1A1A] font-tajawal-bold text-[14px]">
                    {action.title}
                  </Text>
                  <Text className="text-[#717182] font-tajawal-medium text-[12px]">
                    {action.subtitle}
                  </Text>
                </View>
                <Ionicons name="chevron-back" size={18} color={customDesign.darkGrey} />
              </Pressable>
            ))}
          </View>
        </View>

        {/* Boilerplate placeholder note */}
        <View
          className="rounded-[16px] p-[16px] flex flex-row gap-[12px] border-[1.3px]"
          style={{ backgroundColor: customDesign.slightBlue, borderColor: customDesign.lightBlue }}
        >
          <Ionicons name="construct-outline" size={22} color={customDesign.main} />
          <Text
            className="flex-1 font-tajawal-medium text-[13px] leading-[22px]"
            style={{ color: customDesign.main }}
          >
            هذه صفحة رئيسية تجريبية للتأكد من نجاح تسجيل الدخول — ابدأ ببناء تطبيقك من هنا
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export default Home;
