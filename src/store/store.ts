import { configureStore } from "@reduxjs/toolkit";
import { api } from "./api";
import authReducer from "./slices/auth";
import recentReducer from "./slices/recent";
import queueReducer from "./slices/queue";
import sessionReducer from "./slices/session";
import settingsReducer from "./slices/settings";

/** A factory so tests get a fresh store; the app uses the `store` singleton below. */
export function createStore() {
  return configureStore({
    reducer: {
      auth: authReducer,
      session: sessionReducer,
      queue: queueReducer,
      recent: recentReducer,
      settings: settingsReducer,
      [api.reducerPath]: api.reducer,
    },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(api.middleware),
  });
}

export const store = createStore();

export type AppStore = ReturnType<typeof createStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
