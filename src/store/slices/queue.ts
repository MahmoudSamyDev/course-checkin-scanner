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
  /** When a flush last got an answer from the server (epoch ms, server-corrected). Diagnostics only. */
  lastSyncAt: number | null;
}

const initialState: QueueState = { entries: [], report: [], syncing: false, lastSyncAt: null };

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
    /**
     * A flush adds to the report instead of replacing it: a rejection from an earlier flush (who
     * got in without a valid ticket — SCN-QUE-04) must not vanish when the next batch goes out.
     * A later answer for the same scan replaces the earlier line. Cleared on sign-out.
     */
    reportAdded: (state, action: PayloadAction<ReportLine[]>) => {
      const fresh = new Set(action.payload.map((l) => l.clientScanId));
      state.report = [...state.report.filter((l) => !fresh.has(l.clientScanId)), ...action.payload];
    },
    syncingSet: (state, action: PayloadAction<boolean>) => {
      state.syncing = action.payload;
    },
    syncAnswered: (state, action: PayloadAction<number>) => {
      state.lastSyncAt = action.payload;
    },
    queueCleared: (state) => {
      state.entries = [];
      state.report = [];
      state.syncing = false;
      state.lastSyncAt = null;
    },
  },
});

export const {
  queueLoaded,
  scanQueued,
  entriesReplaced,
  reportAdded,
  syncingSet,
  syncAnswered,
  queueCleared,
} = queueSlice.actions;

type S = { queue: QueueState };
export const selectQueue = (s: S) => s.queue.entries;
export const selectReport = (s: S) => s.queue.report;
export const selectSyncing = (s: S) => s.queue.syncing;
export const selectLastSyncAt = (s: S) => s.queue.lastSyncAt;

export default queueSlice.reducer;
