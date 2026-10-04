import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { t } from "@/i18n";
import { colors, fonts, sizes } from "@/theme/tokens";

// Two placeholder tabs for S1; the four real ones (Home · Scan · Students · Profile) land in S6–S8.
export default function TabsLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.cyan,
        tabBarInactiveTintColor: colors.graphite,
        tabBarLabelStyle: { fontFamily: fonts.sansMedium, fontSize: 13 },
        tabBarStyle: {
          backgroundColor: colors.sheet,
          borderTopColor: colors.lineStrong,
          borderTopWidth: 1,
          height: sizes.tabBar + insets.bottom,
          paddingBottom: insets.bottom,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t("tabs.home"),
          tabBarIcon: ({ color }) => <Ionicons name="home-outline" size={20} color={color} />,
        }}
      />
      <Tabs.Screen
        name="scan"
        options={{
          title: t("home.start"),
          tabBarIcon: ({ color }) => <Ionicons name="scan-outline" size={20} color={color} />,
        }}
      />
      <Tabs.Screen
        name="students"
        options={{
          title: t("tabs.students"),
          tabBarIcon: ({ color }) => <Ionicons name="people-outline" size={20} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t("tabs.profile"),
          tabBarIcon: ({ color }) => <Ionicons name="person-outline" size={20} color={color} />,
        }}
      />
    </Tabs>
  );
}
