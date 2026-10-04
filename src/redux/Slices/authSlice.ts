import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { AuthinticatedPassenger_TP } from "@/utils/Types/authTP";

interface AuthState {
  user: AuthinticatedPassenger_TP | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    // Set loading state (for async operations)
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
      if (action.payload) {
        state.error = null; // Clear errors when starting new operation
      }
    },

    // Set authenticated user data
    setUser: (state, action: PayloadAction<AuthinticatedPassenger_TP>) => {
      state.user = action.payload;
      state.isAuthenticated = true;
      state.isLoading = false;
      state.error = null;
    },

    // Clear user data (logout)
    clearUser: (state) => {
      state.user = null;
      state.isAuthenticated = false;
      state.isLoading = false;
      state.error = null;
    },

    // Set authentication error
    setError: (state, action: PayloadAction<string>) => {
      state.error = action.payload;
      state.isLoading = false;
      // Don't clear user data on error - let specific actions decide
    },

    // Clear authentication error
    clearError: (state) => {
      state.error = null;
    },

    // Update user profile (for profile updates)
    updateUser: (state, action: PayloadAction<Partial<AuthinticatedPassenger_TP>>) => {
      if (state.user) {
        state.user = { ...state.user, ...action.payload };
      }
    },

    // Mark session as authenticated on cold-start restore (token validated, full profile loads lazily)
    initializeAuth: (state) => {
      state.isAuthenticated = true;
      state.isLoading = false;
    },

    // Update last login timestamp
    updateLastLogin: (state, action: PayloadAction<string>) => {
      if (state.user) {
        state.user.lastLogin = action.payload;
      }
    },
  },
});

// Export actions
export const {
  setLoading,
  setUser,
  clearUser,
  setError,
  clearError,
  updateUser,
  updateLastLogin,
  initializeAuth,
} = authSlice.actions;

// Export selectors
export const selectAuth = (state: { auth: AuthState }) => state.auth;
export const selectUser = (state: { auth: AuthState }) => state.auth.user;
export const selectIsAuthenticated = (state: { auth: AuthState }) => state.auth.isAuthenticated;
export const selectIsLoading = (state: { auth: AuthState }) => state.auth.isLoading;
export const selectAuthError = (state: { auth: AuthState }) => state.auth.error;

// Export reducer
export default authSlice.reducer;
