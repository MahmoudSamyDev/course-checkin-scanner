import type { ApiSuccess } from "@/domain/api";
import type { Me } from "@/domain/assistant";
import { parseMe } from "@/services/contract/runtime";
import { api } from "@/store/api";
import { authApi } from "../auth/api";

/** A picked image, as plain data (no `FormData` in Redux state — it is built in `query`). */
export interface AvatarFile {
  uri: string;
  name: string;
  /** `image/jpeg` · `image/png` · `image/webp` */
  type: string;
}

/** Field name of the multipart upload. SRS §7.3 says "multipart image"; this is the assumption. */
export const AVATAR_FIELD = "avatar";

/** An avatar upload on a door-side mobile connection needs longer than the 10 s default. */
const AVATAR_TIMEOUT_MS = 30_000;

/** Keep the cached profile in step with a change the server confirmed. */
function patchMe(dispatch: (action: unknown) => unknown, change: Partial<Me>) {
  dispatch(
    authApi.util.updateQueryData("getMe", undefined, (draft) => {
      Object.assign(draft, change);
    }),
  );
}

export const profileApi = api.injectEndpoints({
  endpoints: (build) => ({
    /**
     * `PATCH /assistant/me` (SCN-PRO-03): `{ email }` and/or `{ phone, currentPassword }`. A phone
     * change needs the current password and signs the other devices out (SBR-14); a number held by
     * another assistant is `409 PHONE_TAKEN` with `fields.phone = TAKEN`.
     */
    updateMe: build.mutation<
      Me,
      { email?: string | null; phone?: string; currentPassword?: string }
    >({
      query: (body) => ({ url: "/assistant/me", method: "patch", data: body }),
      transformResponse: (res: ApiSuccess<Me>) => parseMe(res?.data),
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

    /** `POST /assistant/me/avatar` — multipart image → `{ url }` (SCN-PRO-04). */
    uploadAvatar: build.mutation<{ url: string }, AvatarFile>({
      query: (file) => {
        const form = new FormData();
        // React Native's FormData takes a `{ uri, name, type }` file descriptor.
        form.append(AVATAR_FIELD, file as unknown as Blob);
        return {
          url: "/assistant/me/avatar",
          method: "post",
          data: form,
          headers: { "Content-Type": "multipart/form-data" },
          timeout: AVATAR_TIMEOUT_MS,
        };
      },
      transformResponse: (res: ApiSuccess<{ url: string }>) => {
        if (typeof res?.data?.url !== "string") throw new Error("Malformed avatar response");
        return res.data;
      },
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          patchMe(dispatch, { avatarUrl: data.url });
        } catch {
          // the caller shows the failure with a Retry
        }
      },
    }),

    /**
     * `DELETE /assistant/me/avatar` — back to initials (SCN-PRO-04 "a Remove action").
     * **Contract addition** (SD-043): SRS §7.3 lists no endpoint for removing the avatar.
     */
    removeAvatar: build.mutation<void, void>({
      query: () => ({ url: "/assistant/me/avatar", method: "delete" }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          patchMe(dispatch, { avatarUrl: null });
        } catch {
          // the caller shows the failure
        }
      },
    }),
  }),
});

export const {
  useUpdateMeMutation,
  useChangePasswordMutation,
  useUploadAvatarMutation,
  useRemoveAvatarMutation,
} = profileApi;
