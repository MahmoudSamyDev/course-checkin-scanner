import { clearTokens } from "@/services/tokenStore";
import { api } from "@/store/api";
import type { AppDispatch } from "@/store/store";
import { queueCleared } from "@/store/slices/queue";
import { recentCleared } from "@/store/slices/recent";
import { doorCleared } from "@/store/slices/session";
import { signedOut } from "@/store/slices/auth";
import { authApi } from "./api";

/**
 * SCN-AUTH-08. Clears secure storage, **every** RTK Query cache (the roster of a meeting must
 * never outlive the person who was allowed to see it) and the chosen door, then returns to
 * sign-in. The offline queue guard arrives with the queue (S9).
 *
 * `everywhere: false` — this phone only. The server is told on a best-effort basis; if the
 * phone has no signal the local sign-out still happens (the person has decided to leave).
 *
 * `everywhere: true` — every device. This one must **not** pretend: if the server cannot be
 * reached, nothing is signed out and `{ ok: false }` lets the screen say so.
 */
export function signOut(options: { everywhere?: boolean } = {}) {
  return async (dispatch: AppDispatch): Promise<{ ok: boolean }> => {
    const everywhere = options.everywhere === true;

    const request = everywhere
      ? dispatch(authApi.endpoints.logoutAll.initiate())
      : dispatch(authApi.endpoints.logout.initiate());
    const result = await request;
    if (everywhere && "error" in result) return { ok: false };

    await clearTokens().catch(() => undefined);
    dispatch(signedOut());
    dispatch(api.util.resetApiState());
    dispatch(doorCleared());
    dispatch(recentCleared());
    dispatch(queueCleared());
    return { ok: true };
  };
}
