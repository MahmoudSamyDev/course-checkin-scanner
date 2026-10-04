import { Tabs } from "expo-router";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import TabLabel from "@/UI/navigations/TabLabel";
import { customDesign } from "@/configs/customDesign";
import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";

function TabIcon({
  focused,
  iconName,
  title,
}: {
  focused: boolean;
  iconName: ComponentProps<typeof Ionicons>["name"];
  title: string;
}) {
  return (
    <View className="flex-1 items-center">
      <Ionicons
        name={iconName}
        size={20}
        color={focused ? customDesign.main : customDesign.darkGrey}
      />
      <TabLabel title={title} focused={focused} />
    </View>
  );
}

function TabsLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        tabBarShowLabel: false,
        tabBarStyle: {
          backgroundColor: "white",
          borderTopColor: customDesign.lightBlue,
          borderTopWidth: 1,
          height: 70 + insets.bottom,
          paddingBottom: insets.bottom,
          paddingTop: 5,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          headerShown: false,
          tabBarIcon: ({ focused }) => (
            <TabIcon iconName="home-outline" focused={focused} title="الرئيسية" />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          headerShown: false,
          tabBarIcon: ({ focused }) => (
            <TabIcon iconName="person-outline" focused={focused} title="الحساب" />
          ),
        }}
      />
    </Tabs>
  );
}

export default TabsLayout;
