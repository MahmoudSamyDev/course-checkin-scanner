export interface VerifyOtpBody_TP {
  email: string;
  otp: string;
  purpose: "verify_email" | "reset_password";
}

export interface VerifyOtpUser_TP {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  isEmailVerified: boolean;
}

export interface VerifyOtpResponseData_TP {
  message: string;
  tempToken: string;
  tempTokenExpiresIn: number;
  user: VerifyOtpUser_TP;
}

export interface VerifyOtpResponse_TP {
  code: number;
  success: boolean;
  message: string;
  data: VerifyOtpResponseData_TP;
  timestamp: string;
}
export interface UserData_TP {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: string[];
  dateOfBirth: string;
  gender: string;
  phoneNumber: string;
  profileImage: string;
  isEmailVerified: true;
  createdAt: string;
  updatedAt: string;
}
export interface LoginResponsePassenger_TP {
  code: number;
  success: boolean;
  message: string;
  data: {
    message: string;
    tempToken?: string;
    accessToken?: string;
    refreshToken?: string;
    user?: UserData_TP;
  };
}

export interface SetupProfileBody_TP {
  role: "passenger";
  dateOfBirth: string;
  gender: "male" | "female";
  phoneNumber: string;
  profileImage: string;
}

export interface SetupProfileResponseData_TP {
  accessToken: string;
  refreshToken: string;
  user: UserData_TP;
}

export interface SetupProfileResponse_TP {
  code: number;
  success: boolean;
  message: string;
  data: SetupProfileResponseData_TP;
  timestamp: string;
}

export interface RegisterSuccessResponse {
  code: 200;
  success: true;
  message: string;
  data: {
    message: string;
    email: string;
    role: "passenger";
    otpSent: boolean;
  };
  timestamp: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}
export interface RegisterCredentials {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: string;
}

export interface AuthinticatedPassenger_TP {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: string[];
  dateOfBirth?: string;
  gender?: string;
  phoneNumber?: string;
  profileImage?: string;
  isEmailVerified: boolean;
  lastLogin?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CheckAuthUser_TP {
  id: string;
  email: string;
  role: string;
}

export interface CheckAuthResponse {
  code: number;
  success: boolean;
  message: string;
  data: {
    authenticated: boolean;
    user?: CheckAuthUser_TP;
  };
  timestamp: string;
}

export interface LoginResponse {
  success: boolean;
  error?: string | null;
  emailNotVerified?: boolean;
  data?: LoginResponsePassenger_TP["data"];
}
export interface LogOutResponse {
  code: number;
  success: boolean;
  error?: string | null;
  message: string;
  data: {
    message: string;
    loggedOut: boolean;
  };
}
export interface RegisterResponse {
  success: boolean;
  error?: string | null;
  data?: {
    message: string;
    email: string;
    role: "passenger";
    otpSent: boolean;
  };
}

export interface RefreshTokenResponse {
  code: number;
  success: boolean;
  message: string;
  timestamp: string;
}

export interface UserDataOnAuth {
  email: string;
  firstName: string;
  lastName: string;
}
export interface StoredAuth {
  accessToken?: string;
  refreshToken?: string;
  user: UserDataOnAuth;
}
