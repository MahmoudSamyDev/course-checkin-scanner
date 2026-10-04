import { View, Text, TextInput, StyleSheet, KeyboardTypeOptions, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { customDesign } from "@/configs/customDesign";
import { useState } from "react";
interface Props {
  content: string;
  setContent: (value: string) => void;
  placeholder: string;
  label: string;
  secureTextEntry?: boolean;
  keyboardType?: KeyboardTypeOptions;
}
function TextFormInput({
  content,
  setContent,
  placeholder,
  label,
  secureTextEntry,
  keyboardType,
}: Props) {
  const [showPassword, setShowPassword] = useState(false);
  const isSecureField = !!secureTextEntry;

  return (
    <View className="mb-[20px] flex-1">
      <Text className="text-[14px] font-[Tajawal-Bold] text-[#1F1F1F] mb-[8px]">{label}</Text>
      {isSecureField ? (
        <View className="flex-row items-center h-14 rounded-2xl bg-[#E5E7EB]/30 px-4">
          <Pressable onPress={() => setShowPassword(!showPassword)} className="ml-3">
            <Ionicons name={showPassword ? "eye" : "eye-off"} size={20} color={customDesign.main} />
          </Pressable>
          <TextInput
            className="flex-1 text-[15px] text-[#1F1F1F] font-tajawal-light text-left"
            placeholder={placeholder}
            placeholderTextColor="#9CA3AF"
            value={content}
            onChangeText={setContent}
            secureTextEntry={!showPassword}
            keyboardType={keyboardType}
            style={styles.secureTextInputStyle}
            autoCapitalize="none"
          />
        </View>
      ) : (
        <TextInput
          className="h-14 rounded-2xl bg-[#E5E7EB]/30 px-4 text-[15px] text-[#1F1F1F] font-tajawal-light text-left"
          placeholder={placeholder}
          placeholderTextColor="#9CA3AF"
          value={content}
          onChangeText={setContent}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          style={styles.textInputStyle}
          autoCapitalize="none"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  secureTextInputStyle: {
    color: "#1F1F1F",
  },
  textInputStyle: {
    borderColor: "#0000001A",
    borderWidth: 1,
  },
});
export default TextFormInput;
