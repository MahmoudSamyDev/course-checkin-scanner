import { Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";

interface ModalBackButtonProps {
  onClose: () => void;
}
function ModalBackButton({ onClose }: ModalBackButtonProps) {
  return (
    <Pressable onPress={onClose} className="bg-[#ECECF0] rounded-2xl p-2">
      <Ionicons name="chevron-forward-outline" size={24} color="#1A1A1A" />
    </Pressable>
  );
}

export default ModalBackButton;
