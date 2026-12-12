import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";

/**
 * Scan preferences (SCN-PRO-07). Device-local and non-sensitive (SRS §6.4), so they survive
 * sign-out: they belong to the phone at the door, not to a session. Persisted by
 * `services/settingsStore.ts`; the language is separate (`i18n`, it needs a reload).
 */
export interface ScanSettings {
  /** A short tone per verdict (SCN-SCAN-09: "optional beep, default on"). */
  sound: boolean;
  /** The verdict haptics (SCN-SCAN-09). */
  haptics: boolean;
  /** The torch is on when the camera opens (SCN-SCAN-10). */
  torchDefault: boolean;
  /** The screen stays awake while the camera is live. */
  keepAwake: boolean;
}

export const DEFAULT_SETTINGS: ScanSettings = {
  sound: true,
  haptics: true,
  torchDefault: false,
  keepAwake: true,
};

const slice = createSlice({
  name: "settings",
  initialState: DEFAULT_SETTINGS,
  reducers: {
    settingsLoaded: (_state, action: PayloadAction<ScanSettings>) => action.payload,
    settingChanged: <K extends keyof ScanSettings>(
      state: ScanSettings,
      action: PayloadAction<{ key: K; value: ScanSettings[K] }>,
    ) => {
      state[action.payload.key] = action.payload.value;
    },
  },
});

export const { settingsLoaded, settingChanged } = slice.actions;
export const selectSettings = (s: { settings: ScanSettings }) => s.settings;
export default slice.reducer;
