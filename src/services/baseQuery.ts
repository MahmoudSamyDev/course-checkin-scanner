import type { BaseQueryFn } from "@reduxjs/toolkit/query";
import type { AxiosError, AxiosRequestConfig } from "axios";
import { apiClient } from "./apiClient";

type AxiosBaseQueryArgs = {
  url: string;
  method?: AxiosRequestConfig["method"];
  data?: AxiosRequestConfig["data"];
  params?: AxiosRequestConfig["params"];
  headers?: AxiosRequestConfig["headers"];
  timeout?: number;
};

export type BaseQueryError = {
  status?: number;
  data?: unknown;
  message?: string;
  isNetworkError: boolean;
  isTimeout: boolean;
};

/**
 * RTK Query transport over the shared axios client. The bearer token and `X-Client` headers
 * are added by the client's interceptors, so this stays a thin adapter.
 */
export const axiosBaseQuery =
  (): BaseQueryFn<AxiosBaseQueryArgs, unknown, BaseQueryError> =>
  async ({ url, method = "get", data, params, headers, timeout }) => {
    try {
      const result = await apiClient({ url, method, data, params, headers, timeout });
      return { data: result };
    } catch (error) {
      const err = error as AxiosError;
      return {
        error: {
          status: err.response?.status,
          data: err.response?.data,
          message: err.message,
          isNetworkError: !err.response,
          isTimeout: err.code === "ECONNABORTED",
        },
      };
    }
  };
