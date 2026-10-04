export type VerificationStatus_TP = "under_creation" | "pending" | "verified" | "rejected";

export interface PassengerProfile_TP {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  gender: "male" | "female";
  isEmailVerified: boolean;
  address: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  profileImage: string | null;
  verificationStatus: VerificationStatus_TP | string;
  totalTripsCompleted: number;
  nationalId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GetProfileResponse_TP {
  code: number;
  success: boolean;
  message: string;
  data: PassengerProfile_TP;
  timestamp: string;
}

export interface UpdateProfileInfoBody_TP {
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  gender: "male" | "female";
  address: string;
  city: string;
  state: string;
  postalCode: string;
  nationalId: string;
  profileImage: string | null;
}

export interface UpdateProfileEmailBody_TP {
  newEmail: string;
}

export interface SendOtpResponse_TP {
  code: number;
  success: boolean;
  message: string;
  timestamp: string;
}

export interface ProfileMutationResponse_TP {
  code: number;
  success: boolean;
  message: string;
  data: PassengerProfile_TP;
  timestamp: string;
}

export interface DeleteProfileResponse_TP {
  code: number;
  success: boolean;
  message: string;
  timestamp: string;
}
