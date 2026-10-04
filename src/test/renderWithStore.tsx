import { cleanup, render } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { Provider } from "react-redux";
import { api } from "@/store/api";
import { createStore } from "@/store/store";
import type { AppStore } from "@/store/store";

const created = new Set<AppStore>();

/** A store created outside `renderWithStore` (e.g. driven with `dispatch` only) — cleaned up too. */
export function newTrackedStore(): AppStore {
  const store = createStore();
  created.add(store);
  return store;
}

/** Render inside a fresh Redux store (the same reducers and RTK Query slice as the app). */
export async function renderWithStore(ui: ReactElement, store: AppStore = createStore()) {
  created.add(store);
  const result = await render(<Provider store={store}>{ui}</Provider>);
  return { store, ...result };
}

/**
 * Called after every test (jest.setup.ts): drops each store's RTK Query state, which cancels the
 * cache-eviction timers it keeps — otherwise they outlive the test and Jest warns about touching
 * a torn-down environment.
 */
export async function cleanupStores(): Promise<void> {
  await cleanup(); // unmount first, so resetting the stores does not re-render live components
  for (const store of created) store.dispatch(api.util.resetApiState());
  created.clear();
}

// Registered when a test file imports this helper (at its top level, where hooks are legal).
afterEach(cleanupStores);
