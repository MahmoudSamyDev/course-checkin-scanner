import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { PassengerProfile_TP } from "@/utils/Types/profileTP";

interface ProfileState {
  profile: PassengerProfile_TP | null;
}

const initialState: ProfileState = {
  profile: null,
};

const profileSlice = createSlice({
  name: "profile",
  initialState,
  reducers: {
    setProfile: (state, action: PayloadAction<PassengerProfile_TP>) => {
      state.profile = action.payload;
    },
    clearProfile: (state) => {
      state.profile = null;
    },
    updateProfileField: (state, action: PayloadAction<Partial<PassengerProfile_TP>>) => {
      if (state.profile) {
        state.profile = { ...state.profile, ...action.payload };
      }
    },
  },
});

export const { setProfile, clearProfile, updateProfileField } = profileSlice.actions;

export const selectProfile = (state: { profile: ProfileState }) => state.profile.profile;

export default profileSlice.reducer;
