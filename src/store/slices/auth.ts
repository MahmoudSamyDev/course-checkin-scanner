import { createSlice } from "@reduxjs/toolkit";

/**
 * Client-only auth state. Tokens live in `tokenStore` (SecureStore), never here; the
 * assistant's profile lives in the RTK Query cache (`getMe`), never here.
 *
 * `unknown` = cold start, session not yet checked. The route guard waits on it so a restored
 * session never flashes the sign-in screen.
 */
export type AuthStatus = "unknown" | "signedIn" | "signedOut";

interface AuthState {
  status: AuthStatus;
}

const initialState: AuthState = { status: "unknown" };

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    sessionRestored: (state) => {
      state.status = "signedIn";
    },
    signedIn: (state) => {
      state.status = "signedIn";
    },
    signedOut: (state) => {
      state.status = "signedOut";
    },
  },
});

export const { sessionRestored, signedIn, signedOut } = authSlice.actions;

export const selectAuthStatus = (state: { auth: AuthState }) => state.auth.status;

export default authSlice.reducer;
