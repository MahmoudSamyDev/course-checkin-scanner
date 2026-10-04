import { View } from "react-native";
import { router } from "expo-router";
import ProfileNavigationTab from "./ProfileNavigationTab";
import { profileNavigationItems } from "@/utils/data/components";

function ProfileNavigations() {
  return (
    <View className="white-card gap-[16px]">
      {profileNavigationItems.map((item) => (
        <ProfileNavigationTab
          key={item.id}
          title={item.title}
          subtitle={item.subtitle}
          iconName={item.iconName}
          onPress={() => router.push(item.route)}
        />
      ))}
    </View>
  );
}

export default ProfileNavigations;
