import { configureStore } from "@reduxjs/toolkit";
import profileReducer from "./Slices/Profile/profileSlice";
import { profileApis } from "@/api/Features/profileApis";

export const store = configureStore({
  reducer: {
    profile: profileReducer,
    [profileApis.reducerPath]: profileApis.reducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(profileApis.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
