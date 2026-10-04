import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";

/**
 * Which door the assistant is working: the chosen meeting. Client-only; cleared when the
 * window closes and on sign-out (SCN-HOME door picker).
 */
interface SessionState {
  meetingId: string | null;
}

const initialState: SessionState = { meetingId: null };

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
  },
});

export const { doorChosen, doorCleared } = sessionSlice.actions;

export const selectMeetingId = (state: { session: SessionState }) => state.session.meetingId;

export default sessionSlice.reducer;
