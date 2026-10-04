import { Ionicons } from "@expo/vector-icons";
import { Href } from "expo-router";

type BaseItem = {
  id: string;
  title: string;
  subtitle: string;
  iconName: React.ComponentProps<typeof Ionicons>["name"];
};

type NavItems = BaseItem & {
  route: Href;
};

type NotificationToggleItem = BaseItem;

export const helpNavigationItems: NavItems[] = [
  {
    id: "1",
    title: "مركز المساعدة",
    subtitle: "الأسئلة الشائعة والدعم",
    iconName: "help-circle-outline",
    route: "/(root)/(tabs)/profile",
  },
  {
    id: "2",
    title: "تواصل معنا",
    subtitle: "راسلنا عبر البريد",
    iconName: "mail-outline",
    route: "/(root)/(tabs)/profile",
  },
];

export const lawNavigationItems: NavItems[] = [
  {
    id: "1",
    title: "الشروط والأحكام",
    subtitle: "شروط استخدام التطبيق",
    iconName: "document-outline",
    route: "/(root)/(tabs)/profile",
  },
  {
    id: "2",
    title: "سياسة الخصوصية",
    subtitle: "كيف نحمي بياناتك",
    iconName: "shield-checkmark-outline",
    route: "/(root)/(tabs)/profile",
  },
];

export const profileNavigationItems: NavItems[] = [
  {
    id: "personal-data-1",
    title: "البيانات الشخصية",
    subtitle: "الاسم, الصورة, المقاطعة, الخ",
    iconName: "person",
    route: "/(modals)/(profile)/PersonalInfo",
  },
  {
    id: "personal-data-2",
    title: "بريدك الالكتروني",
    subtitle: "تغيير بريدك الالكتروني",
    iconName: "mail",
    route: "/(modals)/(profile)/ChangeEmail",
  },
  {
    id: "personal-data-3",
    title: "الأمان والخصوصية",
    subtitle: "كلمة المرور وإعدادات الأمان",
    iconName: "shield",
    route: "/(modals)/(profile)/SecurityAndPrivacy",
  },
  {
    id: "app-settings",
    title: "إعدادات التطبيق",
    subtitle: "اللغة والإشعارات",
    iconName: "settings",
    route: "/(modals)/(profile)/AppSettings",
  },
  {
    id: "support-help",
    title: "الدعم والمساعدة",
    subtitle: "تواصل معنا والأسئلة الشائعة",
    iconName: "alert-circle",
    route: "/(modals)/(profile)/HelpAndSupport",
  },
];

export const notificationsItems: NotificationToggleItem[] = [
  {
    id: "1",
    title: "الإشعارات العامة",
    subtitle: "آخر التحديثات والتنبيهات",
    iconName: "notifications-outline",
  },
  {
    id: "2",
    title: "إشعارات العروض",
    subtitle: "العروض والخصومات",
    iconName: "time-outline",
  },
  {
    id: "3",
    title: "إشعارات النظام",
    subtitle: "تحديثات التطبيق والأمان",
    iconName: "alert-circle-outline",
  },
];
