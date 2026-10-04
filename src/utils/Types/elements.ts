import { Ionicons } from "@expo/vector-icons";

export interface SettingsItem {
  id: string;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  route: string;
}
