import { useEffect } from "react";
import { hasSession } from "@/services/tokenStore";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectAuthStatus, sessionRestored, signedOut } from "@/store/slices/auth";

/**
 * Cold-start restore: a stored refresh token means there is a session to resume.
 * Runs once from the root layout so every entry route (including a deep link) is covered.
 *
 * S3 extends this with a `GET /assistant/me` check; a network failure there must still
 * resolve to "signed in" — a door app has to open with no signal (SCN-AUTH-05).
 */
export function useRestoreSession(): void {
  const dispatch = useAppDispatch();
  const status = useAppSelector(selectAuthStatus);

  useEffect(() => {
    if (status !== "unknown") return;
    let cancelled = false;

    hasSession()
      .catch(() => false)
      .then((restored) => {
        if (cancelled) return;
        dispatch(restored ? sessionRestored() : signedOut());
      });

    return () => {
      cancelled = true;
    };
  }, [dispatch, status]);
}
