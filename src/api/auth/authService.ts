import { axiosClient } from "@/api/axiosClient";
import { getDeviceInfoHeader } from "@/utils/helpers/deviceInfo";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Error_TP } from "@/utils/Types/generalUsage";
import type {
  VerifyOtpBody_TP,
  VerifyOtpResponse_TP,
  LoginResponsePassenger_TP,
  RegisterSuccessResponse,
  LoginCredentials,
  RegisterCredentials,
  SetupProfileBody_TP,
  SetupProfileResponse_TP,
  CheckAuthResponse,
  LoginResponse,
  LogOutResponse,
  RegisterResponse,
  RefreshTokenResponse,
  StoredAuth,
} from "@/utils/Types/authTP";
import type { SendOtpResponse_TP } from "@/utils/Types/profileTP";

const AUTH_STORAGE_KEY = "@khuta/auth";

/**
 * Login function for passenger authentication
 * @param credentials - Object containing email and password
 * @returns Promise<LoginResponse> - Success/error state with message
 */
export async function loginPassenger(credentials: LoginCredentials): Promise<LoginResponse> {
  try {
    const response: LoginResponsePassenger_TP = await axiosClient.post(
      "/v1/auth/login",
      {
        ...credentials,
        role: "passenger",
      },
      {
        headers: {
          "X-Device-Info": getDeviceInfoHeader(),
        },
      },
    );

    // console.log("[loginPassenger] response received", response);

    return response;
  } catch (error: any) {
    const errorData: Error_TP = error?.response?.data;
    const requestUrl = `${error?.config?.baseURL || ""}${String(error?.config?.url || "")}`;

    console.error("[loginPassenger] request failed", {
      requestUrl,
      status: error?.response?.status,
      responseData: errorData,
      message: error?.message,
    });

    if (error?.response?.status === 403) {
      return {
        success: false,
        emailNotVerified: true,
        error: errorData?.message || "Email not verified.",
      };
    }

    let errorMessage = "Login failed. Please check your credentials.";

    if (errorData) {
      // Use the main message from Error_TP
      errorMessage = errorData?.message || errorMessage;

      // If there are validation issues, show the first one
      if (errorData.error?.issues && errorData.error.issues.length > 0) {
        errorMessage = errorData.error.issues[0].message;
      }
    }

    return {
      success: false,
      error: errorMessage,
    };
  }
}
/**
 * Register function for passenger authentication
 * @param credentials - Object containing registration details
 * @returns Promise<RegisterResponse> - Success/error state with message
 */
export async function RegisterPassenger(
  credentials: RegisterCredentials,
): Promise<RegisterResponse> {
  try {
    const response: RegisterSuccessResponse = await axiosClient.post("/v1/auth/signup", {
      email: credentials.email,
      password: credentials.password,
      firstName: credentials.firstName,
      lastName: credentials.lastName,
      role: "passenger",
    });

    if (response && response.success && response.data) {
      return {
        success: true,
        error: null,
        data: response.data,
      };
    }

    // If response is undefined (due to axios interceptor issue), treat as error
    return {
      success: false,
      error: "Network error. Please try again.",
    };
  } catch (error: any) {
    const errorData: Error_TP | undefined = error?.response?.data;
    const requestUrl = `${error?.config?.baseURL || ""}${String(error?.config?.url || "")}`;

    console.error("[RegisterPassenger] request failed", {
      requestUrl,
      status: error?.response?.status,
      responseData: errorData,
      message: error?.message,
    });

    let errorMessage = "Registration failed. Please check your details.";

    if (errorData) {
      errorMessage = errorData?.message || errorMessage;

      if (errorData.error?.issues && errorData.error.issues.length > 0) {
        errorMessage = errorData.error.issues[0].message;
      }
    } else if (error?.message) {
      errorMessage = error.message;
    }

    return {
      success: false,
      error: errorMessage,
    };
  }
}

/**
 * Verify OTP function for passenger authentication
 * @param credentials - Object containing email, OTP, and purpose
 * @returns Promise<VerifyOtpResponse_TP> - Verified OTP response from the backend
 */
export async function verifyOtp(credentials: VerifyOtpBody_TP): Promise<VerifyOtpResponse_TP> {
  try {
    const response: VerifyOtpResponse_TP = await axiosClient.post("/v1/auth/verify-otp", {
      email: credentials.email,
      otp: credentials.otp,
      purpose: credentials.purpose,
    });

    if (response && response.success && response.data?.tempToken && response.data?.user) {
      return response;
    }

    throw new Error(response?.message || "OTP verification failed. Please try again.");
  } catch (error: any) {
    const errorData: Error_TP = error?.response?.data;

    let errorMessage = "OTP verification failed. Please check the code and try again.";

    if (errorData) {
      errorMessage = errorData?.message || errorMessage;

      if (errorData.error?.issues && errorData.error.issues.length > 0) {
        errorMessage = errorData.error.issues[0].message;
      }
    }

    throw new Error(errorMessage);
  }
}

/**
 * Send (resend) OTP to email for a given purpose
 * @param email - recipient email
 * @param purpose - 'verify_email' | 'reset_password'
 * @returns Promise<SendOtpResponse_TP>
 */
export async function sendOtp(
  email: string,
  purpose: "verify_email" | "reset_password" = "verify_email",
): Promise<SendOtpResponse_TP> {
  try {
    const response: SendOtpResponse_TP = await axiosClient.post("/v1/auth/send-otp", {
      email,
      purpose,
    });

    if (response && response.success) return response;

    throw new Error(response?.message || "Failed to send OTP");
  } catch (error: any) {
    const errorData: Error_TP = error?.response?.data;
    let errorMessage = "Failed to send OTP. Please try again.";
    if (errorData) {
      errorMessage = errorData?.message || errorMessage;
      if (errorData.error?.issues && errorData.error.issues.length > 0) {
        errorMessage = errorData.error.issues[0].message;
      }
    } else if (error?.message) {
      errorMessage = error.message;
    }

    throw new Error(errorMessage);
  }
}

/**
 * Logout function for passenger
 * @returns Promise<LogOutResponse> - Success/error state
 */
export async function logoutPassenger(): Promise<LogOutResponse> {
  return logoutWithRefresh(false);
}

/**
 * Rotate the session tokens. Web clients send no body — the server reads the
 * refreshToken HttpOnly cookie and writes a new access/refresh token pair as cookies.
 * @returns Promise<boolean> — true if rotation succeeded, false on any error
 */
export async function refreshToken(): Promise<boolean> {
  try {
    const response: RefreshTokenResponse = await axiosClient.post("/v1/auth/refresh");
    return !!(response && response.success);
  } catch {
    return false;
  }
}

export async function getStoredAuth(): Promise<StoredAuth | null> {
  try {
    const raw = await AsyncStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StoredAuth;
  } catch (e) {
    console.error("[getStoredAuth] failed to read AsyncStorage", e);
    return null;
  }
}

export async function saveStoredAuth(auth: StoredAuth): Promise<void> {
  await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
}

export async function clearStoredAuth(): Promise<void> {
  try {
    await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
  } catch (e) {
    console.error("[clearStoredAuth] failed to clear AsyncStorage", e);
  }
}

/**
 * Logout using refresh token stored in AsyncStorage.
 * Posts to `/v1/auth/logout` with payload { logoutAll, refreshToken }
 */
export async function logoutWithRefresh(logoutAll = false): Promise<LogOutResponse> {
  try {
    const stored = await getStoredAuth();
    console.log("Stored Data", stored);
    const refreshToken = stored?.refreshToken;
    const accessToken = stored?.accessToken;

    const response: LogOutResponse = await axiosClient.post(
      "/v1/auth/logout",
      { logoutAll, refreshToken },
      {
        headers: {
          ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
        },
      },
    );

    if (response.success) await clearStoredAuth();

    return response;
  } catch (error: any) {
    const errorData: LogOutResponse | undefined = error?.response?.data;
    if (errorData) return errorData;

    return {
      code: 500,
      success: false,
      error: error?.message || "Network error",
      message: error?.message || "Network error",
      data: { message: error?.message || "Network error", loggedOut: false },
    };
  }
}
/**
 * Logout using refresh token stored in AsyncStorage.
 * Posts to `/v1/auth/logout` with payload { logoutAll, refreshToken }
 */
export async function logoutFromAllSessions(): Promise<LogOutResponse> {
  try {
    const stored = await getStoredAuth();
    const accessToken = stored?.accessToken;

    const response: LogOutResponse = await axiosClient.post(
      "/v1/auth/logout",
      { logoutAll: true },
      {
        headers: {
          ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
        },
      },
    );

    if (response.success) await clearStoredAuth();

    return response;
  } catch (error: any) {
    const errorData: LogOutResponse | undefined = error?.response?.data;
    if (errorData) return errorData;

    return {
      code: 500,
      success: false,
      error: error?.message || "Network error",
      message: error?.message || "Network error",
      data: { message: error?.message || "Network error", loggedOut: false },
    };
  }
}

/**
 * Verifies whether the stored access token is still valid.
 * Called on every cold start to gate the root layout.
 * Throws on network/server errors so the caller can distinguish
 * them from an explicit "not authenticated" response from the backend.
 */
export async function checkAuth(accessToken: string): Promise<CheckAuthResponse> {
  const response: CheckAuthResponse = await axiosClient.post(
    "/v1/auth/check-auth",
    {},
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );
  return response;
}

/**
 * Placeholder for the future setup-profile API.
 * The screen can be wired to this later without changing its shape.
 */
export async function setupProfile(
  tempToken: string,
  body: SetupProfileBody_TP,
): Promise<SetupProfileResponse_TP> {
  const response: SetupProfileResponse_TP = await axiosClient.post(
    "/v1/auth/setup-profile",
    {
      ...body,
    },
    {
      headers: {
        Authorization: `Bearer ${tempToken}`,
      },
    },
  );

  if (
    response?.success &&
    response.data?.accessToken &&
    response.data?.refreshToken &&
    response.data?.user
  ) {
    await saveStoredAuth({
      accessToken: response.data.accessToken,
      refreshToken: response.data.refreshToken,
      user: response.data.user,
    });
  }

  return response;
}

/**
 * Sending OTP to email for verification or password reset.
 * @param email
 * @returns
 */
export async function sentOtpToEmail(email: string) {
  const response = await axiosClient.post("/v1/auth/send-otp", {
    email,
    purpose: "reset_password",
  });
  return response;
}

export async function verifyOtpForPasswordReset(body: VerifyOtpBody_TP) {
  const response = await axiosClient.post("/v1/auth/verify-otp", {
    ...body,
    purpose: "reset_password",
  });
  return response;
}

export async function resetPassword(tempToken: string, newPassword: string) {
  const response = await axiosClient.post(
    "/v1/auth/reset-password",
    { newPassword },
    {
      headers: {
        Authorization: `Bearer ${tempToken}`,
      },
    },
  );
  return response;
}

/**
 * Verify OTP sent to a new email during profile email change.
 * Unlike verifyOtp(), success does not require a tempToken in the response.
 */
export async function verifyEmailChangeOtp(
  newEmail: string,
  otp: string,
): Promise<SendOtpResponse_TP> {
  try {
    const response: SendOtpResponse_TP = await axiosClient.post("/v1/auth/verify-otp", {
      email: newEmail,
      otp,
      purpose: "verify_email",
    });

    if (response && response.success) return response;
    throw new Error(response?.message || "فشل التحقق من الرمز.");
  } catch (error: any) {
    const errorData: Error_TP = error?.response?.data;
    let errorMessage = "فشل التحقق من الرمز، حاول مرة أخرى.";
    if (errorData) {
      errorMessage = errorData.message || errorMessage;
      if (errorData.error?.issues && errorData.error.issues.length > 0) {
        errorMessage = errorData.error.issues[0].message;
      }
    } else if (error?.message) {
      errorMessage = error.message;
    }
    throw new Error(errorMessage);
  }
}
