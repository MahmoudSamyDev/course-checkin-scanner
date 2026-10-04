import { View, Text, Pressable } from "react-native";
import { useState } from "react";

const filters = ["الكل", "غير المقروءة", "العروض"];

function Filter() {
  const [active, setActive] = useState("الكل");

  return (
    <View className="flex flex-row gap-[8px]">
      {filters.map((item) => {
        const isActive = active === item;

        return (
          <Pressable
            key={item + isActive}
            onPress={() => setActive(item)}
            style={[
              {
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 999,
              },
              isActive && {
                backgroundColor: "#fff",

                shadowColor: "#000",
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.1,
                shadowRadius: 2,

                elevation: 3,
              },
            ]}
          >
            <Text className="text-[#1A1A1A] font-tajawal-light text-[14px]">{item}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default Filter;
