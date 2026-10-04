import type { SessionEndReason } from "@/domain/auth";
import { api } from "@/store/api";
import { sessionEnded } from "@/store/slices/auth";
import { queueCleared } from "@/store/slices/queue";
import { recentCleared } from "@/store/slices/recent";
import { doorCleared } from "@/store/slices/session";
import type { AppDispatch } from "@/store/store";

/**
 * The server ended this session (expired refresh, deactivated, device revoked). Tokens are
 * already cleared by the API client; here: remember why, drop every cache — a deactivated
 * assistant must not keep a roster on screen (SAC-10) — and clear the chosen door.
 */
export function handleSessionEnded(dispatch: AppDispatch, reason: SessionEndReason): void {
  dispatch(sessionEnded(reason));
  dispatch(api.util.resetApiState());
  dispatch(doorCleared());
  dispatch(recentCleared());
  dispatch(queueCleared());
}
