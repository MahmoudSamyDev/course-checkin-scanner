// src/services/baseQueryWithAxios.ts

import type { BaseQueryFn } from "@reduxjs/toolkit/query";
import type { AxiosRequestConfig, AxiosError } from "axios";
import { axiosClient } from "./axiosClient";
import { getStoredAuth } from "./auth/authService";

type AxiosBaseQueryArgs = {
  url: string;
  method: AxiosRequestConfig["method"];
  data?: AxiosRequestConfig["data"];
  params?: AxiosRequestConfig["params"];
  headers?: AxiosRequestConfig["headers"];
};

type BaseQueryError = {
  status?: number;
  data?: unknown;
  message?: string;
  isNetworkError?: boolean;
  isTimeout?: boolean;
};

export const axiosBaseQuery =
  (): BaseQueryFn<AxiosBaseQueryArgs, unknown, BaseQueryError> =>
  async ({ url, method, data, params, headers }) => {
    try {
      // Retrieve stored auth and add Authorization header if token exists
      const auth = await getStoredAuth();
      const authHeaders = auth?.accessToken ? { Authorization: `Bearer ${auth.accessToken}` } : {};

      const result = await axiosClient({
        url,
        method,
        data,
        params,
        headers: { ...authHeaders, ...headers },
      });

      return { data: result };
    } catch (error) {
      const err = error as AxiosError;

      // 🔴 Network error (offline or DNS)
      const isNetworkError = !err.response;

      // 🔴 Timeout detection
      const isTimeout = err.code === "ECONNABORTED";

      return {
        error: {
          status: err.response?.status,
          data: err.response?.data,
          message: err.message,
          isNetworkError,
          isTimeout,
        },
      };
    }
  };
