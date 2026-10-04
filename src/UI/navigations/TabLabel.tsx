import { Text } from "react-native";
import { customDesign } from "@/configs/customDesign";

interface TabLabelProps {
  title: string;
  focused: boolean;
}

export default function TabLabel({ title, focused }: TabLabelProps) {
  return (
    <Text
      numberOfLines={1}
      ellipsizeMode="clip"
      style={{
        fontFamily: focused ? "Tajawal-Bold" : "Tajawal-Regular",
        fontSize: 12,
        color: focused ? customDesign.main : customDesign.darkGrey,
        textAlign: "center",
        width: "100%",
      }}
    >
      {title}
    </Text>
  );
}
