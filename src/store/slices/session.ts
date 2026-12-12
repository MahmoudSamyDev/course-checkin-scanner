import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";

/**
 * Which door the assistant is working: the chosen meeting. Client-only; cleared when the
 * window closes and on sign-out (SCN-HOME door picker).
 *
 * `studentsIntent` is a one-shot request to the Students tab from another tab: focus the search
 * ("can't scan? find the student" — SCN-SCAN-11) or open one student's sheet (a recent scan —
 * SCN-HOME-05). The Students screen carries it out and clears it. It holds a booking reference
 * at most — no name, and memory only.
 */
export type StudentsIntent = { kind: "search" } | { kind: "open"; reference: string };

interface SessionState {
  meetingId: string | null;
  studentsIntent: StudentsIntent | null;
}

const initialState: SessionState = { meetingId: null, studentsIntent: null };

const sessionSlice = createSlice({
  name: "session",
  initialState,
  reducers: {
    doorChosen: (state, action: PayloadAction<string>) => {
      state.meetingId = action.payload;
    },
    doorCleared: (state) => {
      state.meetingId = null;
    },
    studentsIntentSet: (state, action: PayloadAction<StudentsIntent>) => {
      state.studentsIntent = action.payload;
    },
    studentsIntentDone: (state) => {
      state.studentsIntent = null;
    },
  },
});

export const { doorChosen, doorCleared, studentsIntentSet, studentsIntentDone } =
  sessionSlice.actions;

export const selectMeetingId = (state: { session: SessionState }) => state.session.meetingId;
export const selectStudentsIntent = (state: { session: SessionState }) =>
  state.session.studentsIntent;

export default sessionSlice.reducer;
