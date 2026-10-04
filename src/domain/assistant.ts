import type { Bilingual } from "./api";

/** Dashboard DR-21 + SDR-02: who may use the app. */
export type AppAccess = "NONE" | "INVITED" | "ACTIVE";

export interface Assistant {
  id: string;
  fullName: Bilingual;
  /** Egyptian mobile in national form (`01XXXXXXXXX`); the unique sign-in identity (SD-002). */
  phone: string;
  /** Shown to the assistant about themself only — never any student's email (SNFR-PRIV-01). */
  email: string | null;
  avatarUrl: string | null;
  appAccess: AppAccess;
  isActive: boolean;
}

/** The centre's contact, shown in Help and on "your access was removed" (SCN-PRO-08). */
export interface CentreContact {
  phone: string;
  whatsapp: string;
}

/** `GET /assistant/me` (SRS §7.3). */
export type Me = Assistant & { centre: CentreContact };
