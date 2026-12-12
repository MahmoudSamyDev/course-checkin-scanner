import AsyncStorage from "@react-native-async-storage/async-storage";
import { DEFAULT_SETTINGS } from "@/store/slices/settings";
import type { ScanSettings } from "@/store/slices/settings";

/** Scan preferences on disk (SCN-PRO-07). Four booleans, nothing else. */
export const SETTINGS_KEY = "scanner.settings";

export async function loadSettings(): Promise<ScanSettings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    const parsed = (raw ? JSON.parse(raw) : {}) as Record<string, unknown>;
    // Re-pick each known key; anything missing or of the wrong type falls back to the default.
    const pick = (key: keyof ScanSettings) =>
      typeof parsed[key] === "boolean" ? (parsed[key] as boolean) : DEFAULT_SETTINGS[key];
    return {
      sound: pick("sound"),
      haptics: pick("haptics"),
      torchDefault: pick("torchDefault"),
      keepAwake: pick("keepAwake"),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: ScanSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Storage unavailable: the choice still holds for this session.
  }
}
