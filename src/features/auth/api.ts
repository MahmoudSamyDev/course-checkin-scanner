import type { ApiSuccess } from "@/domain/api";
import type { Me } from "@/domain/assistant";
import { api } from "@/store/api";

export const authApi = api.injectEndpoints({
  endpoints: (build) => ({
    /** `GET /assistant/me` — profile, access flags and centre contact (SCN-AUTH-05). */
    getMe: build.query<Me, void>({
      query: () => ({ url: "/assistant/me" }),
      transformResponse: (res: ApiSuccess<Me>) => res.data,
      providesTags: ["Me"],
    }),
  }),
});

export const { useGetMeQuery } = authApi;
