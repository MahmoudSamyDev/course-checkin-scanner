import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import { enqueue } from "@/domain/queue";
import type { QueuedScan, ReportLine } from "@/domain/queue";

export type { QueuedScan } from "@/domain/queue";

/**
 * Offline scan queue (SCN-QUE-*). `entries` is persisted (4 fields, no student data — see
 * `services/queueStore.ts`); `report` holds names and lives in memory only (SNFR-PRIV-03).
 */
interface QueueState {
  entries: QueuedScan[];
  report: ReportLine[];
  syncing: boolean;
}

const initialState: QueueState = { entries: [], report: [], syncing: false };

const queueSlice = createSlice({
  name: "queue",
  initialState,
  reducers: {
    queueLoaded: (state, action: PayloadAction<QueuedScan[]>) => {
      // Anything scanned before the disk read finished stays; loaded entries go first.
      const have = new Set(state.entries.map((e) => e.clientScanId));
      state.entries = [
        ...action.payload.filter((e) => !have.has(e.clientScanId)),
        ...state.entries,
      ];
    },
    scanQueued: (state, action: PayloadAction<QueuedScan>) => {
      const next = enqueue(state.entries, action.payload);
      if (next) state.entries = next;
    },
    entriesReplaced: (state, action: PayloadAction<QueuedScan[]>) => {
      state.entries = action.payload;
    },
    reportSet: (state, action: PayloadAction<ReportLine[]>) => {
      state.report = action.payload;
    },
    syncingSet: (state, action: PayloadAction<boolean>) => {
      state.syncing = action.payload;
    },
    queueCleared: (state) => {
      state.entries = [];
      state.report = [];
      state.syncing = false;
    },
  },
});

export const { queueLoaded, scanQueued, entriesReplaced, reportSet, syncingSet, queueCleared } =
  queueSlice.actions;

type S = { queue: QueueState };
export const selectQueue = (s: S) => s.queue.entries;
export const selectReport = (s: S) => s.queue.report;
export const selectSyncing = (s: S) => s.queue.syncing;

export default queueSlice.reducer;
