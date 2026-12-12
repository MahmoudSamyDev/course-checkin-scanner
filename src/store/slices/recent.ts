import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";

/**
 * This device's last 10 verdicts (SCN-HOME-05). **In memory only** and cleared on sign-out: it
 * holds a display name, which must never reach device storage (SNFR-PRIV-03).
 */
export interface RecentScan {
  id: string; // clientScanId
  at: number; // server-corrected epoch ms
  name: string | null;
  /** Booking reference, so the row can open the student's sheet (SCN-HOME-05). Memory only. */
  reference: string | null;
  outcome: "admitted" | "already" | "refused" | "queued" | "unreachable";
}

const MAX = 10;
const slice = createSlice({
  name: "recent",
  initialState: { items: [] as RecentScan[] },
  reducers: {
    scanRecorded: (state, action: PayloadAction<RecentScan>) => {
      state.items = [
        action.payload,
        ...state.items.filter((i) => i.id !== action.payload.id),
      ].slice(0, MAX);
    },
    recentCleared: (state) => {
      state.items = [];
    },
  },
});

export const { scanRecorded, recentCleared } = slice.actions;
export const selectRecent = (s: { recent: { items: RecentScan[] } }) => s.recent.items;
export default slice.reducer;
