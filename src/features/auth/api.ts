import type { ApiSuccess } from "@/domain/api";
import type { Me } from "@/domain/assistant";
import type { ActivateRequest, AuthResult, LoginRequest, SetPasswordRequest } from "@/domain/auth";
import { parseAuthResult, parseMe } from "@/services/contract/runtime";
import { setTokens } from "@/services/tokenStore";
import { api } from "@/store/api";
import { signedIn } from "@/store/slices/auth";

/**
 * Persist a successful sign-in in the right order: tokens first (so the very next request is
 * authenticated), then the profile into the cache, then flip the app to signed-in.
 */
async function completeSignIn(
  dispatch: (action: unknown) => unknown,
  result: AuthResult,
): Promise<void> {
  await setTokens({ accessToken: result.accessToken, refreshToken: result.refreshToken });
  // Awaited: an upsert still in flight would make the next `getMe` think a request is running.
  await dispatch(authApi.util.upsertQueryData("getMe", undefined, result.assistant));
  dispatch(signedIn());
}

export const authApi = api.injectEndpoints({
  endpoints: (build) => ({
    /** `GET /assistant/me` — profile, access flags and centre contact (SCN-AUTH-05). */
    getMe: build.query<Me, void>({
      query: () => ({ url: "/assistant/me" }),
      transformResponse: (res: ApiSuccess<Me>) => parseMe(res?.data),
      providesTags: ["Me"],
    }),

    /** `POST /assistant/auth/login` (SCN-AUTH-01). */
    login: build.mutation<AuthResult, LoginRequest>({
      query: (body) => ({ url: "/assistant/auth/login", method: "post", data: body }),
      transformResponse: (res: ApiSuccess<AuthResult>) => parseAuthResult(res?.data),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          await completeSignIn(dispatch, data);
        } catch {
          // A failure is the caller's to handle (`unwrap()` rejects there); swallowing it here
          // keeps it from also surfacing as an unhandled promise rejection.
        }
      },
    }),

    /** `POST /assistant/auth/activate` → a 5-minute ticket for the password step (SCN-AUTH-02). */
    activate: build.mutation<{ activationTicket: string }, ActivateRequest>({
      query: (body) => ({ url: "/assistant/auth/activate", method: "post", data: body }),
      transformResponse: (res: ApiSuccess<{ activationTicket: string }>) => res.data,
    }),

    /** `POST /assistant/auth/set-password` — signs the new assistant in (SCN-AUTH-02/03). */
    setPassword: build.mutation<AuthResult, SetPasswordRequest>({
      query: (body) => ({ url: "/assistant/auth/set-password", method: "post", data: body }),
      transformResponse: (res: ApiSuccess<AuthResult>) => parseAuthResult(res?.data),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          await completeSignIn(dispatch, data);
        } catch {
          // A failure is the caller's to handle (`unwrap()` rejects there); swallowing it here
          // keeps it from also surfacing as an unhandled promise rejection.
        }
      },
    }),

    logout: build.mutation<void, void>({
      query: () => ({ url: "/assistant/auth/logout", method: "post" }),
    }),

    logoutAll: build.mutation<void, void>({
      query: () => ({ url: "/assistant/auth/logout-all", method: "post" }),
    }),
  }),
});

export const { useGetMeQuery, useLoginMutation, useActivateMutation, useSetPasswordMutation } =
  authApi;
