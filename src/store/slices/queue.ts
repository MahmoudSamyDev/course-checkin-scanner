import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";

/**
 * Offline scan queue (S9, SCN-QUE-*). Registered now so the store shape is stable.
 * An entry is exactly the `/checkin/sync` request item (SRS §7.3) — it holds **no student
 * data**, and a queued scan is never presented as an admission (SCN-QUE-02).
 */
export interface QueuedScan {
  clientScanId: string;
  payload: string;
  meetingId: string;
  scannedAt: string;
}

interface QueueState {
  entries: QueuedScan[];
}

const initialState: QueueState = { entries: [] };

const queueSlice = createSlice({
  name: "queue",
  initialState,
  reducers: {
    scanQueued: (state, action: PayloadAction<QueuedScan>) => {
      state.entries.push(action.payload);
    },
    scansSynced: (state, action: PayloadAction<string[]>) => {
      const done = new Set(action.payload);
      state.entries = state.entries.filter((e) => !done.has(e.clientScanId));
    },
  },
});

export const { scanQueued, scansSynced } = queueSlice.actions;

export const selectQueue = (state: { queue: QueueState }) => state.queue.entries;

export default queueSlice.reducer;
