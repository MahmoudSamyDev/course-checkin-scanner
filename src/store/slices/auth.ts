import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { SessionEndReason } from "@/domain/auth";

/**
 * Client-only auth state. Tokens live in `tokenStore` (SecureStore), never here; the
 * assistant's profile lives in the RTK Query cache (`getMe`), never here.
 *
 * `unknown` = cold start, session not yet checked. The route guard waits on it so a restored
 * session never flashes the sign-in screen. `notice` is why the app signed itself out, shown
 * once on the sign-in screen (a voluntary sign-out has none).
 */
export type AuthStatus = "unknown" | "signedIn" | "signedOut";

interface AuthState {
  status: AuthStatus;
  notice: SessionEndReason | null;
}

const initialState: AuthState = { status: "unknown", notice: null };

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    sessionRestored: (state) => {
      state.status = "signedIn";
    },
    signedIn: (state) => {
      state.status = "signedIn";
      state.notice = null;
    },
    /** A voluntary sign-out, or "no session at cold start". */
    signedOut: (state) => {
      state.status = "signedOut";
    },
    /** The server ended the session; remember why, for the sign-in screen. */
    sessionEnded: (state, action: PayloadAction<SessionEndReason>) => {
      state.status = "signedOut";
      state.notice = action.payload;
    },
    noticeDismissed: (state) => {
      state.notice = null;
    },
  },
});

export const { sessionRestored, signedIn, signedOut, sessionEnded, noticeDismissed } =
  authSlice.actions;

export const selectAuthStatus = (state: { auth: AuthState }) => state.auth.status;
export const selectAuthNotice = (state: { auth: AuthState }) => state.auth.notice;

export default authSlice.reducer;
