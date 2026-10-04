import { createApi } from "@reduxjs/toolkit/query/react";
import { axiosBaseQuery } from "@/api/baseQueryWithAxios";
import type {
  PassengerProfile_TP,
  GetProfileResponse_TP,
  UpdateProfileInfoBody_TP,
  UpdateProfileEmailBody_TP,
  SendOtpResponse_TP,
  ProfileMutationResponse_TP,
  DeleteProfileResponse_TP,
} from "@/utils/Types/profileTP";

export const profileApis = createApi({
  reducerPath: "profileApis",
  baseQuery: axiosBaseQuery(),
  tagTypes: ["Profile"],
  endpoints: (builder) => ({
    /* Get profile info */
    getProfile: builder.query<PassengerProfile_TP, void>({
      query: () => ({
        url: `/v1/profile/info`,
        method: "GET",
      }),
      transformResponse: (response: GetProfileResponse_TP) => response.data,
      providesTags: ["Profile"],
    }),

    /* Update general profile info */
    updateProfileInfo: builder.mutation<PassengerProfile_TP, UpdateProfileInfoBody_TP>({
      query: (body) => ({
        url: `/v1/profile/info`,
        method: "PUT",
        data: body,
      }),
      transformResponse: (response: ProfileMutationResponse_TP) => response.data,
      invalidatesTags: ["Profile"],
    }),

    /* Update profile email — only sends OTP to new address, does not update profile yet */
    updateProfileEmail: builder.mutation<SendOtpResponse_TP, UpdateProfileEmailBody_TP>({
      query: (body) => ({
        url: `/v1/profile/email`,
        method: "PUT",
        data: body,
      }),
    }),

    /* Delete account */
    deleteProfile: builder.mutation<DeleteProfileResponse_TP, void>({
      query: () => ({
        url: `/v1/profile`,
        method: "DELETE",
      }),
    }),
  }),
});

export const {
  useGetProfileQuery,
  useUpdateProfileInfoMutation,
  useUpdateProfileEmailMutation,
  useDeleteProfileMutation,
} = profileApis;
