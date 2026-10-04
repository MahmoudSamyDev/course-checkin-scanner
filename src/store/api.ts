import { createApi } from "@reduxjs/toolkit/query/react";
import { axiosBaseQuery } from "@/services/baseQuery";

/**
 * The single RTK Query slice. Features add their endpoints with `api.injectEndpoints` in
 * `src/features/<feature>/api.ts`. Tags are the only invalidation mechanism (no manual refetch).
 */
export const api = createApi({
  reducerPath: "api",
  baseQuery: axiosBaseQuery(),
  tagTypes: ["Me", "ActiveMeetings", "Roster"],
  endpoints: () => ({}),
});
