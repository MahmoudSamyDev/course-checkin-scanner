import { useRef } from "react";
import { View, TextInput } from "react-native";

interface Props {
  otp: string[];
  setOtp: (otp: string[]) => void;
  isInvalid?: boolean;
  onClear?: () => void;
}

export default function OtpInput({ otp, setOtp, isInvalid = false, onClear }: Props) {
  const inputRefs = useRef<(TextInput | null)[]>([]);

  function handleChange(value: string, index: number) {
    const cleaned = value.replace(/\D/g, "");
    onClear?.();

    // Paste: distribute digits across all boxes from the start
    if (cleaned.length > 1) {
      const digits = cleaned.slice(0, 6);
      const newOtp = ["", "", "", "", "", ""];
      for (let i = 0; i < digits.length; i++) {
        newOtp[i] = digits[i];
      }
      setOtp(newOtp);
      inputRefs.current[Math.min(digits.length, 5)]?.focus();
      return;
    }

    // Single digit or backspace
    const newOtp = [...otp];
    newOtp[index] = cleaned;
    setOtp(newOtp);
    if (cleaned && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handleKeyPress(key: string, index: number) {
    if (key !== "Backspace") return;

    const newOtp = [...otp];
    if (otp[index]) {
      // Box has a digit: clear it explicitly (RTL cursor lands before the digit,
      // so the native input never fires onChangeText — we must clear it here)
      newOtp[index] = "";
      setOtp(newOtp);
      onClear?.();
    } else if (index > 0) {
      // Box is already empty: step back and clear the previous digit
      newOtp[index - 1] = "";
      setOtp(newOtp);
      inputRefs.current[index - 1]?.focus();
    }
  }

  return (
    <View className="flex-row-reverse justify-center gap-2">
      {otp.map((digit, index) => (
        <TextInput
          key={index}
          ref={(ref) => {
            inputRefs.current[index] = ref;
          }}
          className={`h-12 w-12 rounded-[12px] text-center text-[18px] text-[#1F1F1F] p-0 ${
            digit ? "bg-white" : "bg-[#E5E7EB]"
          }`}
          value={digit}
          onChangeText={(v) => handleChange(v, index)}
          onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, index)}
          keyboardType="numeric"
          selectTextOnFocus
          style={{
            borderWidth: isInvalid ? 1 : digit ? 1 : 0,
            borderColor: isInvalid ? "#EF4444" : "#0000001A",
            textAlign: "center",
            textAlignVertical: "center",
          }}
        />
      ))}
    </View>
  );
}
