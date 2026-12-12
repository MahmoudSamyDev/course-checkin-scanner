import type { Assistant, CentreContact } from "@/domain/assistant";

/** docs/DUMMY_DATA.md §1–§2. Mock-only: absent from release builds (SMK-05/06). */
export const centre: CentreContact = { phone: "+201000000001", whatsapp: "+201000000001" };

export interface SeedAssistant extends Assistant {
  /** Mock credentials — never anything real. */
  password: string | null;
  activationCode: string | null;
  /** ISO — A2's code expires at the end of 31 Oct 2026, Cairo (after the demo moment; SD-039). */
  activationExpiresAt: string | null;
}

export const seedAssistants: readonly SeedAssistant[] = [
  {
    id: "asst-1",
    fullName: { ar: "سارة محمود عبد الرحمن", en: "Sara Mahmoud" },
    phone: "01000000001",
    email: "sara.m@example.com",
    avatarUrl: null,
    appAccess: "ACTIVE",
    isActive: true,
    password: "scanner-demo",
    activationCode: null,
    activationExpiresAt: null,
  },
  {
    id: "asst-2",
    fullName: { ar: "كريم فتحي سليم", en: "Karim Fathy" },
    phone: "01000000002",
    email: null,
    avatarUrl: null,
    appAccess: "INVITED",
    isActive: true,
    password: null,
    activationCode: "K7P2QX9M",
    activationExpiresAt: "2026-10-31T21:59:59.000Z", // end of 31 Oct, Cairo (UTC+2 after DST)
  },
  {
    id: "asst-3",
    fullName: { ar: "نورهان عادل", en: "Nourhan Adel" },
    phone: "01000000003",
    email: "nourhan@example.com",
    avatarUrl: null,
    appAccess: "ACTIVE",
    isActive: false,
    password: "scanner-demo",
    activationCode: null,
    activationExpiresAt: null,
  },
  {
    id: "asst-4",
    fullName: { ar: "محمد سيد", en: "Mohamed Sayed" },
    phone: "01000000004",
    email: null,
    avatarUrl: null,
    appAccess: "NONE",
    isActive: true,
    password: null,
    activationCode: null,
    activationExpiresAt: null,
  },
];
