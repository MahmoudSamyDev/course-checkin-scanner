import type { ApiSuccess } from "@/domain/api";
import type { Me } from "@/domain/assistant";
import { api } from "@/store/api";
import { authApi } from "../auth/api";

export const profileApi = api.injectEndpoints({
  endpoints: (build) => ({
    /** `PATCH /assistant/me` — email now; the phone (needs the password) is a later screen. */
    updateEmail: build.mutation<Me, { email: string | null }>({
      query: (body) => ({ url: "/assistant/me", method: "patch", data: body }),
      transformResponse: (res: ApiSuccess<Me>) => res.data,
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(authApi.util.upsertQueryData("getMe", undefined, data));
        } catch {
          // the caller handles the failure through unwrap()
        }
      },
    }),

    /** `POST /assistant/me/password` — signs the other devices out (SBR-14). */
    changePassword: build.mutation<void, { currentPassword: string; newPassword: string }>({
      query: (body) => ({ url: "/assistant/me/password", method: "post", data: body }),
    }),
  }),
});

export const { useUpdateEmailMutation, useChangePasswordMutation } = profileApi;
