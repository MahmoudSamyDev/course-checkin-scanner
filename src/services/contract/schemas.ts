import { z } from "zod";

/**
 * The shape of every response in SRS §7.3, as strict Zod schemas. **Strict** means an extra field
 * fails — which is how the contract proves that no email and no amount ever reaches this client
 * (SNFR-PRIV-01): the shapes have no place for them, and a response that carries one is a defect.
 *
 * These run against the mock today (`contract.test.ts`) and against a staging backend in S11 by
 * pointing the same test at the real API. They are the contract, written as code.
 */

const iso = z.string().refine((s) => !Number.isNaN(Date.parse(s)), "ISO-8601 timestamp");
const bilingual = z.strictObject({ ar: z.string(), en: z.string() });
const localizedName = z.strictObject({ ar: z.string().min(1), en: z.string().nullable() });

const envelope = <T extends z.ZodTypeAny>(data: T) => z.strictObject({ data, serverTime: iso });

// ── Errors ──────────────────────────────────────────────────────────────────────────────────────
export const errorSchema = z.strictObject({
  error: z.strictObject({
    code: z.string(),
    message: z.string(),
    fields: z.record(z.string(), z.string()).optional(),
    retryAfterSeconds: z.number().optional(),
    attemptsRemaining: z.number().optional(),
  }),
  serverTime: iso,
});

// ── Assistant ───────────────────────────────────────────────────────────────────────────────────
export const meSchema = envelope(
  z.strictObject({
    id: z.string(),
    fullName: bilingual,
    phone: z.string().regex(/^01[0125]\d{8}$/),
    email: z.string().nullable(),
    avatarUrl: z.string().nullable(),
    appAccess: z.enum(["NONE", "INVITED", "ACTIVE"]),
    isActive: z.boolean(),
    centre: z.strictObject({ phone: z.string(), whatsapp: z.string() }),
  }),
);

export const authResultSchema = envelope(
  z.strictObject({
    accessToken: z.string().min(1),
    refreshToken: z.string().min(1),
    assistant: meSchema.shape.data,
  }),
);

export const refreshSchema = envelope(
  z.strictObject({ accessToken: z.string().min(1), refreshToken: z.string().min(1) }),
);

export const activateSchema = envelope(z.strictObject({ activationTicket: z.string().min(1) }));
export const emptySchema = envelope(z.strictObject({}));
export const avatarSchema = envelope(z.strictObject({ url: z.string().min(1) }));

// ── Home ────────────────────────────────────────────────────────────────────────────────────────
export const activeMeetingSchema = z.strictObject({
  id: z.string(),
  sessionId: z.string(),
  sessionCode: z.string().regex(/^[A-Z]{3}-\d{4}-[A-Z]$/),
  course: z.strictObject({ code: z.string(), title: bilingual }),
  number: z.number().int().min(1),
  count: z.number().int().min(1),
  startsAt: iso,
  endsAt: iso,
  window: z.strictObject({
    opensAt: iso,
    closesAt: iso,
    state: z.enum(["OPENS_IN", "OPEN", "CLOSING_SOON", "CLOSED"]),
  }),
  location: z.strictObject({ name: bilingual, room: bilingual.nullable() }),
  instructor: bilingual,
  arrived: z.number().int().min(0),
  expected: z.number().int().min(0),
});

export const activeSchema = envelope(
  z.strictObject({ open: z.array(activeMeetingSchema), next: activeMeetingSchema.nullable() }),
);

// ── Roster ──────────────────────────────────────────────────────────────────────────────────────
const checkInInfo = z.strictObject({
  id: z.string(),
  at: iso,
  by: z.strictObject({ id: z.string(), name: bilingual }),
  method: z.enum(["SCAN", "MANUAL"]),
  undoableUntil: iso.nullable(),
});

export const rosterStudentSchema = z.strictObject({
  bookingId: z.string(),
  reference: z.string().regex(/^KM-\d{4}-[0-9A-Z]{6}$/),
  name: localizedName,
  department: bilingual,
  phone: z.string().regex(/^01[0125]\d{8}$/),
  checkIn: checkInInfo.nullable(),
  attended: z.number().int().min(0),
  meetings: z.array(
    z.strictObject({
      meetingId: z.string(),
      number: z.number().int().min(1),
      startsAt: iso,
      status: z.enum(["ARRIVED", "NOT_YET", "UPCOMING"]),
      checkedInAt: iso.nullable(),
    }),
  ),
});

export const rosterSchema = z.strictObject({
  data: z.strictObject({
    meetingId: z.string(),
    readOnly: z.boolean(),
    students: z.array(rosterStudentSchema),
  }),
  meta: z.strictObject({ total: z.number().int().min(0) }),
  serverTime: iso,
});

// ── The verdict ─────────────────────────────────────────────────────────────────────────────────
export const verdictDataSchema = z.strictObject({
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
    .strictObject({ name: localizedName, department: bilingual, reference: z.string() })
    .nullable(),
  meeting: z
    .strictObject({ id: z.string(), number: z.number().int(), count: z.number().int() })
    .nullable(),
  attended: z.strictObject({ count: z.number().int(), of: z.number().int() }).nullable(),
  first: z.strictObject({ at: iso, by: bilingual }).nullable(),
  correct: z.strictObject({ course: bilingual, startsAt: iso }).nullable(),
  checkIn: z.strictObject({ id: z.string(), undoableUntil: iso }).nullable(),
});
export const verdictSchema = envelope(verdictDataSchema);

export const undoSchema = envelope(
  z.strictObject({
    checkInId: z.string(),
    meetingId: z.string(),
    arrived: z.number().int().min(0),
    expected: z.number().int().min(0),
  }),
);

export const syncSchema = envelope(
  z.strictObject({
    results: z.array(
      z.union([
        z.strictObject({ clientScanId: z.string().nullable(), verdict: verdictDataSchema }),
        z.strictObject({
          clientScanId: z.string().nullable(),
          error: errorSchema.shape.error,
        }),
      ]),
    ),
  }),
);
