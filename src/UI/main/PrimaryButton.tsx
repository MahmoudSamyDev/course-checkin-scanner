import { StyleSheet, Text, Pressable } from "react-native";
import { customDesign } from "@/configs/customDesign";

interface Props {
  content: string;
  handler: () => void;
  disabled?: boolean;
}

function PrimaryButton({ content, handler, disabled = false }: Props) {
  return (
    <Pressable
      className={`w-full h-[56px] flex flex-row rounded-[18px] items-center justify-center mb-4 ${disabled ? 'opacity-50' : 'opacity-100'}`}
      style={disabled ? [styles.primaryButton, { elevation: 0, shadowOpacity: 0 }] : styles.primaryButton}
      onPress={disabled ? undefined : handler}
      disabled={disabled}
    >
      <Text
        className="text-[16px] font-tajawal-medium text-center text-[#FFFFFF] flex-1 w-full"
        style={styles.textStyle}
      >
        {content}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  primaryButton: {
    shadowColor: "#118EF7",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 30,
    elevation: 10,
    backgroundColor: customDesign.main,
  },
  textStyle: {
    color: "#FFFFFF",
  },
});

export default PrimaryButton;
