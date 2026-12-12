import { z } from "zod";
import type { Me } from "@/domain/assistant";
import type { AuthResult } from "@/domain/auth";
import type { ActiveResponse, RosterResponse } from "@/domain/session";
import type { Verdict } from "@/domain/verdict";

/**
 * Runtime checks on what the server sends (SNFR-REL-04: "every response is parsed defensively").
 *
 * Deliberately **lenient**, unlike the strict contract in `schemas.ts` (the proposal for the
 * backend team): only the fields the screens actually read are checked, unknown fields are
 * dropped rather than rejected, and display formats (references, session codes) are not
 * re-validated — so a backend that adds a harmless field never takes the door down. What *is*
 * checked is what would otherwise crash a screen or mislead it: enums the UI switches on, and
 * every timestamp, because `Date.parse` of garbage is `NaN` and a `NaN` window reads as "open".
 *
 * A response that fails throws from `transformResponse`; RTK Query turns that into an ordinary
 * failed request, which every screen already has a designed state for.
 */

const iso = z.string().refine((s) => !Number.isNaN(Date.parse(s)), "ISO-8601 timestamp");
const bilingual = z.object({ ar: z.string(), en: z.string() });
const localizedName = z.object({ ar: z.string(), en: z.string().nullable() });

const me = z.object({
  id: z.string(),
  fullName: bilingual,
  phone: z.string(),
  email: z.string().nullable(),
  avatarUrl: z.string().nullable(),
  appAccess: z.enum(["NONE", "INVITED", "ACTIVE"]),
  isActive: z.boolean(),
  centre: z.object({ phone: z.string(), whatsapp: z.string() }),
});

const authResult = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  assistant: me,
});

const activeMeeting = z.object({
  id: z.string(),
  sessionId: z.string(),
  sessionCode: z.string(),
  course: z.object({ code: z.string(), title: bilingual }),
  number: z.number(),
  count: z.number(),
  startsAt: iso,
  endsAt: iso,
  window: z.object({
    opensAt: iso,
    closesAt: iso,
    state: z.enum(["OPENS_IN", "OPEN", "CLOSING_SOON", "CLOSED"]),
  }),
  location: z.object({ name: bilingual, room: bilingual.nullable() }),
  instructor: bilingual,
  arrived: z.number(),
  expected: z.number(),
});

const active = z.object({ open: z.array(activeMeeting), next: activeMeeting.nullable() });

const roster = z.object({
  meetingId: z.string(),
  readOnly: z.boolean(),
  students: z.array(
    z.object({
      bookingId: z.string(),
      reference: z.string(),
      name: localizedName,
      department: bilingual,
      phone: z.string(),
      checkIn: z
        .object({
          id: z.string(),
          at: iso,
          by: z.object({ id: z.string(), name: bilingual }),
          method: z.enum(["SCAN", "MANUAL"]),
          undoableUntil: iso.nullable(),
        })
        .nullable(),
      attended: z.number(),
      meetings: z.array(
        z.object({
          meetingId: z.string(),
          number: z.number(),
          startsAt: iso,
          status: z.enum(["ARRIVED", "NOT_YET", "UPCOMING"]),
          checkedInAt: iso.nullable(),
        }),
      ),
    }),
  ),
});

const verdict = z.object({
  clientScanId: z.string(),
  kind: z.enum(["ADMITTED", "ALREADY", "REJECTED"]),
  code: z.enum([
    "VALID",
    "ALREADY_CHECKED_IN",
    "MALFORMED",
    "WINDOW_CLOSED",
    "INVALID_SIGNATURE",
    "NOT_FOUND",
    "NOT_PAID",
    "CANCELLED",
    "EXPIRED",
    "WRONG_SESSION",
    "NO_MEETING_TODAY",
  ]),
  student: z
    .object({ name: localizedName, department: bilingual, reference: z.string() })
    .nullable(),
  meeting: z.object({ id: z.string(), number: z.number(), count: z.number() }).nullable(),
  attended: z.object({ count: z.number(), of: z.number() }).nullable(),
  first: z.object({ at: iso, by: bilingual }).nullable(),
  correct: z.object({ course: bilingual, startsAt: iso }).nullable(),
  checkIn: z.object({ id: z.string(), undoableUntil: iso }).nullable(),
});

export class MalformedResponseError extends Error {
  constructor(what: string) {
    // Never the body: it can hold a student's name (SNFR-PRIV-02).
    super(`Malformed ${what} response`);
    this.name = "MalformedResponseError";
  }
}

function check<T>(schema: z.ZodType, what: string) {
  return (data: unknown): T => {
    const result = schema.safeParse(data);
    if (!result.success) throw new MalformedResponseError(what);
    return result.data as T;
  };
}

export const parseMe = check<Me>(me, "profile");
export const parseAuthResult = check<AuthResult>(authResult, "sign-in");
export const parseActive = check<ActiveResponse>(active, "active meetings");
export const parseRoster = check<RosterResponse>(roster, "roster");
export const parseVerdict = check<Verdict>(verdict, "verdict");

/** For the sync batch: one bad item must not sink the others. `null` = not usable. */
export function tryParseVerdict(data: unknown): Verdict | null {
  const result = verdict.safeParse(data);
  return result.success ? (result.data as Verdict) : null;
}
