import type { Me } from "./assistant";

/** SDR-04: what the API records about the phone an assistant signs in from. */
export interface DeviceInfo {
  /** Client-generated UUID, kept in SecureStore until uninstall (SRS §6.4). */
  deviceId: string;
  platform: "android" | "ios";
  model: string;
  osVersion: string;
  appVersion: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

/** `login` and `set-password` answer with the token pair and the profile (SCN-AUTH-04). */
export interface AuthResult extends AuthTokens {
  assistant: Me;
}

/** Why the app signed itself out; the sign-in screen explains it (SCN-AUTH-06, SAC-10). */
export type SessionEndReason = "sessionExpired" | "inactive" | "revoked";

export interface LoginRequest {
  /** E.164, `+201XXXXXXXXX` (SCN-AUTH-01). */
  phone: string;
  password: string;
  device: DeviceInfo;
}

export interface ActivateRequest {
  phone: string;
  code: string;
  device: DeviceInfo;
}

export interface SetPasswordRequest {
  activationTicket: string;
  password: string;
}
