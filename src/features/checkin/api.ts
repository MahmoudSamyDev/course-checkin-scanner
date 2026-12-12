import type { ApiSuccess } from "@/domain/api";
import type { ActiveResponse, RosterResponse } from "@/domain/session";
import type { Verdict } from "@/domain/verdict";
import {
  parseActive,
  parseRoster,
  parseVerdict,
  tryParseVerdict,
} from "@/services/contract/runtime";
import { api } from "@/store/api";

/**
 * The check-in contract as RTK Query endpoints (SRS §7.3, engineering §3). Names match the SRS;
 * `transformResponse` unwraps `{ data }`; tags are the only invalidation. The screens (S6–S8)
 * only consume these hooks — no screen talks to axios.
 */

/** Polling, exactly where the SRS says (SCN-HOME-03, SCN-STU-09): while a window is open. */
export const ACTIVE_POLL_MS = 30_000;
export const ROSTER_POLL_MS = 60_000;

/** A door cannot wait: the check-in path times out at 4 s (SRS §7.2). */
export const CHECKIN_TIMEOUT_MS = 4000;

export interface ConfirmArgs {
  payload: string;
  meetingId: string;
  /** Generated **once per user action** and reused on every retry — the idempotency key (SBR-07). */
  clientScanId: string;
  deviceId: string;
}

export interface ManualArgs {
  bookingId: string;
  meetingId: string;
  clientScanId: string;
}

export interface UndoResult {
  checkInId: string;
  meetingId: string;
  arrived: number;
  expected: number;
}

export interface SyncArgs {
  scans: { clientScanId: string; payload: string; meetingId: string; scannedAt: string }[];
}

export interface SyncResult {
  results: (
    | { clientScanId: string | null; verdict: Verdict }
    | { clientScanId: string | null; error: unknown }
  )[];
}

export const checkinApi = api.injectEndpoints({
  endpoints: (build) => ({
    /** `GET /checkin/active` — open meetings (with their windows and tallies) and the next one. */
    getActive: build.query<ActiveResponse, void>({
      query: () => ({ url: "/checkin/active" }),
      transformResponse: (res: ApiSuccess<ActiveResponse>) => parseActive(res?.data),
      providesTags: ["ActiveMeetings"],
    }),

    /** `GET /checkin/meetings/{id}/roster` — the paid roster, never paginated (≤ ~40). */
    getRoster: build.query<RosterResponse, string>({
      query: (meetingId) => ({ url: `/checkin/meetings/${meetingId}/roster` }),
      transformResponse: (res: ApiSuccess<RosterResponse>) => parseRoster(res?.data),
      providesTags: ["Roster"],
    }),

    /** `POST /checkin/confirm` — the scan path: one round trip (SD-007). */
    confirmCheckIn: build.mutation<Verdict, ConfirmArgs>({
      query: (body) => ({
        url: "/checkin/confirm",
        method: "post",
        data: body,
        timeout: CHECKIN_TIMEOUT_MS,
      }),
      // A verdict the card cannot render becomes "couldn't reach the server" + Retry with the
      // same clientScanId — never a crash, never a guessed outcome.
      transformResponse: (res: ApiSuccess<Verdict>) => parseVerdict(res?.data),
      // A recorded or already-recorded check-in changes the count and the roster; a refusal does not.
      invalidatesTags: (verdict) =>
        verdict && (verdict.code === "VALID" || verdict.code === "ALREADY_CHECKED_IN")
          ? ["ActiveMeetings", "Roster"]
          : [],
    }),

    /** `POST /checkin/manual` — the student sheet's "Check in" (SAC-06). */
    manualCheckIn: build.mutation<Verdict, ManualArgs>({
      query: (body) => ({
        url: "/checkin/manual",
        method: "post",
        data: body,
        timeout: CHECKIN_TIMEOUT_MS,
      }),
      // A verdict the card cannot render becomes "couldn't reach the server" + Retry with the
      // same clientScanId — never a crash, never a guessed outcome.
      transformResponse: (res: ApiSuccess<Verdict>) => parseVerdict(res?.data),
      invalidatesTags: (verdict) =>
        verdict && (verdict.code === "VALID" || verdict.code === "ALREADY_CHECKED_IN")
          ? ["ActiveMeetings", "Roster"]
          : [],
    }),

    /** `POST /checkin/undo` — own check-ins, within 5 minutes (SAC-07). */
    undoCheckIn: build.mutation<UndoResult, { checkInId: string }>({
      query: (body) => ({ url: "/checkin/undo", method: "post", data: body }),
      transformResponse: (res: ApiSuccess<UndoResult>) => res.data,
      invalidatesTags: ["ActiveMeetings", "Roster"],
    }),

    /** `POST /checkin/sync` — the offline queue flush, batches of ≤ 25 (S9). */
    syncCheckIns: build.mutation<SyncResult, SyncArgs>({
      query: (body) => ({ url: "/checkin/sync", method: "post", data: body }),
      // An item whose verdict is unusable is left out: its entry stays queued and is sent again,
      // rather than being counted as acknowledged (SCN-QUE-05).
      transformResponse: (res: ApiSuccess<SyncResult>): SyncResult => ({
        results: (Array.isArray(res?.data?.results) ? res.data.results : []).flatMap(
          (r): SyncResult["results"] => {
            if (!r || typeof r !== "object") return [];
            if ("verdict" in r) {
              const verdict = tryParseVerdict(r.verdict);
              return verdict ? [{ clientScanId: r.clientScanId, verdict }] : [];
            }
            return "error" in r ? [r] : [];
          },
        ),
      }),
      invalidatesTags: ["ActiveMeetings", "Roster"],
    }),
  }),
});

export const {
  useGetActiveQuery,
  useGetRosterQuery,
  useConfirmCheckInMutation,
  useManualCheckInMutation,
  useUndoCheckInMutation,
  useSyncCheckInsMutation,
} = checkinApi;
