import type { Bilingual } from "@/domain/api";
import { cairo } from "@/domain/cairo";
import type { BookingStatus, LocalizedName, TicketStatus } from "@/domain/session";
import { ticketPayload } from "../crypto";
import { createRng } from "../rng";

/**
 * The seeded world (docs/DUMMY_DATA.md §3–§5), deterministic: the same RNG seed, so screenshots
 * and tests are stable (SMK-02). It deliberately contains what the real database has and the app
 * must never show — emails and amounts — so the contract tests can prove they never leak.
 */

export interface SessionRec {
  id: string;
  code: string; // ETB-2610-A
  course: { code: string; title: Bilingual };
  location: { name: Bilingual; room: Bilingual | null };
  instructor: Bilingual;
  /** Scanner-mock-only: exists to overlap another session so two doors can be open (SCN-HOME-07). */
  scannerOnly: boolean;
}

export interface MeetingRec {
  id: string;
  sessionId: string;
  number: number;
  startsAt: number; // epoch ms
  endsAt: number;
}

export interface StudentRec {
  id: string;
  name: LocalizedName;
  department: Bilingual;
  phone: string;
  /** In the database, never in a response (SNFR-PRIV-01). */
  email: string;
}

export interface BookingRec {
  id: string;
  studentId: string;
  sessionId: string;
  reference: string; // KM-2610-7QX4PD
  status: BookingStatus;
  /** In the database, never in a response (SNFR-PRIV-01). */
  amountEgp: number;
}

export interface TicketRec {
  id: string; // uuid
  bookingId: string;
  status: TicketStatus;
}

export interface CheckInRec {
  id: string;
  ticketId: string;
  bookingId: string;
  meetingId: string;
  at: number;
  byAssistantId: string;
  method: "SCAN" | "MANUAL";
  clientScanId: string;
  undoneAt: number | null;
}

export interface World {
  sessions: SessionRec[];
  meetings: MeetingRec[];
  students: StudentRec[];
  bookings: BookingRec[];
  tickets: TicketRec[];
  checkIns: CheckInRec[];
}

// ── Reference data ─────────────────────────────────────────────────────────────────────────────

const INSTRUCTOR: Bilingual = { ar: "م. كريم مصطفى حسن", en: "Eng. Karim Mostafa Hassan" };
const NC: Bilingual = { ar: "المركز الهندسي — مدينة نصر", en: "Engineering Hub, Nasr City" };
const DK: Bilingual = { ar: "المركز الهندسي — الدقي", en: "Engineering Hub, Dokki" };
const room = (n: number): Bilingual => ({ ar: `قاعة ${n}`, en: `Room ${n}` });

const DEPT = {
  CIVIL: { ar: "مدني", en: "Civil" },
  STRUCT: { ar: "إنشائي", en: "Structural" },
  ARCH: { ar: "معماري", en: "Architecture" },
  CM: { ar: "إدارة التشييد", en: "Construction Management" },
  SURV: { ar: "مساحة", en: "Surveying" },
  ENV: { ar: "هندسة البيئة", en: "Environmental Engineering" },
} satisfies Record<string, Bilingual>;

const SESSIONS: Omit<SessionRec, "id">[] = [
  {
    code: "ETB-2610-A",
    course: { code: "C1", title: { ar: "ETABS للتحليل والتصميم", en: "ETABS Analysis & Design" } },
    location: { name: NC, room: room(2) },
    instructor: INSTRUCTOR,
    scannerOnly: false,
  },
  {
    code: "RCD-2610-A",
    course: { code: "C3", title: { ar: "التصميم الخرساني — ECP 203", en: "RC Design — ECP 203" } },
    location: { name: DK, room: room(1) },
    instructor: INSTRUCTOR,
    scannerOnly: false,
  },
  {
    code: "SHD-2609-A",
    course: { code: "C6", title: { ar: "الرسومات التنفيذية", en: "Shop Drawings" } },
    location: { name: NC, room: null },
    instructor: INSTRUCTOR,
    scannerOnly: false,
  },
  {
    code: "STL-2611-A",
    course: { code: "C5", title: { ar: "ورشة التصميم المعدني", en: "Steel Workshop" } },
    location: { name: NC, room: null },
    instructor: INSTRUCTOR,
    scannerOnly: false,
  },
  {
    code: "SAF-2610-X",
    course: { code: "C2", title: { ar: "SAFE لتصميم البلاطات", en: "SAFE Slab Design" } },
    location: { name: NC, room: room(3) },
    instructor: INSTRUCTOR,
    scannerOnly: true,
  },
];

/** [date, from, to] in Cairo wall-clock time (DUMMY_DATA §3). */
const MEETINGS: Record<string, [string, string, string][]> = {
  "ETB-2610-A": [
    ["2026-10-17", "10:00", "14:00"],
    ["2026-10-24", "10:00", "14:00"],
    ["2026-10-31", "10:00", "14:00"],
    ["2026-11-07", "10:00", "14:00"],
  ],
  "RCD-2610-A": [
    ["2026-10-13", "18:00", "21:00"],
    ["2026-10-20", "18:00", "21:00"],
    ["2026-10-27", "18:00", "21:00"],
    ["2026-11-03", "18:00", "21:00"],
    ["2026-11-10", "18:00", "21:00"],
  ],
  "SHD-2609-A": [
    ["2026-09-05", "10:00", "14:00"],
    ["2026-09-12", "10:00", "14:00"],
    ["2026-09-19", "10:00", "14:00"],
    ["2026-09-26", "10:00", "14:00"],
  ],
  "STL-2611-A": [["2026-11-14", "10:00", "16:00"]],
  "SAF-2610-X": [["2026-10-24", "11:00", "17:00"]],
};

/** How many paid bookings each session has (DUMMY_DATA §3). ETB's 13 are the named students. */
const PAID: Record<string, number> = {
  "ETB-2610-A": 13,
  "RCD-2610-A": 27,
  "SHD-2609-A": 25,
  "STL-2611-A": 9,
  "SAF-2610-X": 8,
};

// ── The named ETB roster (DUMMY_DATA §4) ───────────────────────────────────────────────────────

interface Named {
  key: string; // S1…S14
  ar: string;
  en: string | null;
  dept: Bilingual;
  ref: string;
  phone: string;
  /** Cairo `HH:mm` per ETB meeting number, or null. */
  m1: string | null;
  m2: string | null;
}

const NAMED: Named[] = [
  {
    key: "S1",
    ar: "عمر عادل فتحي",
    en: "Omar Adel Fathy",
    dept: DEPT.CIVIL,
    ref: "KM-2610-7QX4PD",
    phone: "01000000101",
    m1: "10:05",
    m2: null,
  },
  {
    key: "S2",
    ar: "نور الدين سمير",
    en: "Nour El-Din Samir",
    dept: DEPT.STRUCT,
    ref: "KM-2610-3MZ8RA",
    phone: "01100000102",
    m1: null,
    m2: "10:08",
  },
  {
    key: "S3",
    ar: "مريم هاني يوسف",
    en: "Mariam Hany Youssef",
    dept: DEPT.ARCH,
    ref: "KM-2610-2DH5NC",
    phone: "01200000103",
    m1: "10:02",
    m2: "10:01",
  },
  {
    key: "S4",
    ar: "يوسف طارق إبراهيم",
    en: "Youssef Tarek Ibrahim",
    dept: DEPT.CM,
    ref: "KM-2610-8KX1VP",
    phone: "01500000104",
    m1: "09:58",
    m2: null,
  },
  {
    key: "S5",
    ar: "سلمى أشرف محمود",
    en: "Salma Ashraf Mahmoud",
    dept: DEPT.ENV,
    ref: "KM-2610-6FR2QM",
    phone: "01000000105",
    m1: null,
    m2: null,
  },
  {
    key: "S6",
    ar: "أحمد رضا جلال",
    en: null,
    dept: DEPT.SURV,
    ref: "KM-2610-4WK9NB",
    phone: "01100000106",
    m1: "10:11",
    m2: "10:14",
  },
  {
    key: "S7",
    ar: "عبد الرحمن محمد عبد العظيم الشربيني",
    en: null,
    dept: DEPT.CIVIL,
    ref: "KM-2610-5JQ7TB",
    phone: "01022200107",
    m1: null,
    m2: null,
  },
  {
    key: "S8",
    ar: "حبيبة عز الدين",
    en: "Habiba Ezz El-Din",
    dept: DEPT.STRUCT,
    ref: "KM-2610-9ZN4HM",
    phone: "01122200108",
    m1: "10:07",
    m2: "10:19",
  },
  {
    key: "S10",
    ar: "رنا شريف",
    en: "Rana Sherif",
    dept: DEPT.ARCH,
    ref: "KM-2610-7TM3WD",
    phone: "01022200110",
    m1: "10:14",
    m2: "10:21",
  },
  {
    key: "S11",
    ar: "خالد نبيل",
    en: "Khaled Nabil",
    dept: DEPT.CM,
    ref: "KM-2610-2PV9GX",
    phone: "01122200111",
    m1: null,
    m2: null,
  },
  {
    key: "S12",
    ar: "آية جمال",
    en: "Aya Gamal",
    dept: DEPT.SURV,
    ref: "KM-2610-6HR1LQ",
    phone: "01222200112",
    m1: "10:03",
    m2: "10:06",
  },
  {
    key: "S13",
    ar: "طارق صبحي",
    en: "Tarek Sobhy",
    dept: DEPT.CIVIL,
    ref: "KM-2610-3XK5NF",
    phone: "01022200113",
    m1: null,
    m2: "10:25",
  },
  {
    key: "S14",
    ar: "منة الله حسن",
    en: "Mennatallah Hassan",
    dept: DEPT.STRUCT,
    ref: "KM-2610-8BG4VT",
    phone: "01122200114",
    m1: "10:09",
    m2: "10:12",
  },
];

// ── Name pools for the other sessions' students ────────────────────────────────────────────────

const FIRST: [string, string][] = [
  ["دينا", "Dina"],
  ["كريم", "Karim"],
  ["هبة", "Heba"],
  ["إسلام", "Islam"],
  ["ندى", "Nada"],
  ["مصطفى", "Mostafa"],
  ["لمياء", "Lamia"],
  ["عمرو", "Amr"],
  ["سلمى", "Salma"],
  ["باسم", "Bassem"],
  ["رحاب", "Rehab"],
  ["وليد", "Walid"],
  ["هدى", "Hoda"],
  ["تامر", "Tamer"],
  ["شيماء", "Shaimaa"],
  ["أيمن", "Ayman"],
  ["ريم", "Reem"],
  ["حازم", "Hazem"],
  ["غادة", "Ghada"],
  ["زياد", "Ziad"],
];
const LAST: [string, string][] = [
  ["حسام الدين", "Hossam El-Din"],
  ["فؤاد", "Fouad"],
  ["عبد الله", "Abdallah"],
  ["سعد", "Saad"],
  ["الخطيب", "El-Khatib"],
  ["منصور", "Mansour"],
  ["رشدي", "Roshdy"],
  ["البنا", "El-Banna"],
  ["نصر", "Nasr"],
  ["عثمان", "Othman"],
  ["زكي", "Zaki"],
  ["شاهين", "Shaheen"],
  ["الجمال", "El-Gamal"],
  ["عوض", "Awad"],
  ["ماهر", "Maher"],
  ["لطفي", "Lotfy"],
  ["بدوي", "Badawy"],
  ["القاضي", "El-Kady"],
  ["حمدي", "Hamdy"],
  ["يونس", "Younis"],
];
const DEPT_ORDER = [DEPT.CIVIL, DEPT.STRUCT, DEPT.ARCH, DEPT.CM, DEPT.SURV];
const REF_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

function hashSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function buildWorld(): World {
  // One deterministic RNG for the whole seed — never `Math.random()` (DUMMY_DATA §7.1).
  const rng = createRng(hashSeed("scanner-v1"));
  const hex = (n: number) =>
    Array.from({ length: n }, () => Math.floor(rng() * 16).toString(16)).join("");
  const uuid = () =>
    `${hex(8)}-${hex(4)}-4${hex(3)}-${"89ab"[Math.floor(rng() * 4)]}${hex(3)}-${hex(12)}`;
  const refTail = () =>
    Array.from({ length: 6 }, () => REF_ALPHABET[Math.floor(rng() * 32)]).join("");

  const world: World = {
    sessions: [],
    meetings: [],
    students: [],
    bookings: [],
    tickets: [],
    checkIns: [],
  };
  const sessionByCode = new Map<string, SessionRec>();

  for (const [i, s] of SESSIONS.entries()) {
    const rec: SessionRec = { id: `ses-${i + 1}`, ...s };
    world.sessions.push(rec);
    sessionByCode.set(rec.code, rec);
    MEETINGS[rec.code].forEach(([date, from, to], j) => {
      world.meetings.push({
        id: `mtg-${rec.code}-${j + 1}`,
        sessionId: rec.id,
        number: j + 1,
        startsAt: cairo(date, from),
        endsAt: cairo(date, to),
      });
    });
  }

  let studentSeq = 0;
  const addBooking = (
    session: SessionRec,
    student: Omit<StudentRec, "id" | "email"> & { email?: string },
    reference: string,
    status: BookingStatus = "PAID",
    ticketStatus: TicketStatus = status === "CANCELLED" ? "CANCELLED" : "VALID",
  ) => {
    studentSeq += 1;
    const studentRec: StudentRec = {
      id: `stu-${studentSeq}`,
      email: student.email ?? `student${studentSeq}@example.com`,
      name: student.name,
      department: student.department,
      phone: student.phone,
    };
    world.students.push(studentRec);
    const booking: BookingRec = {
      id: `bkg-${studentSeq}`,
      studentId: studentRec.id,
      sessionId: session.id,
      reference,
      status,
      amountEgp: 1500 + (studentSeq % 4) * 250,
    };
    world.bookings.push(booking);
    world.tickets.push({ id: uuid(), bookingId: booking.id, status: ticketStatus });
    return booking;
  };

  // ETB: the 13 named, paid students (in table order — roster order is the app's job, not the seed's)
  const etb = sessionByCode.get("ETB-2610-A") as SessionRec;
  const etbMeetings = world.meetings.filter((m) => m.sessionId === etb.id);
  const asst1 = "asst-1";
  for (const n of NAMED) {
    const booking = addBooking(
      etb,
      { name: { ar: n.ar, en: n.en }, department: n.dept, phone: n.phone },
      n.ref,
    );
    const ticket = world.tickets.find((t) => t.bookingId === booking.id) as TicketRec;
    ([n.m1, n.m2] as const).forEach((time, idx) => {
      if (!time) return;
      const meeting = etbMeetings[idx];
      const date = ["2026-10-17", "2026-10-24"][idx];
      world.checkIns.push({
        id: `ci-seed-${world.checkIns.length + 1}`,
        ticketId: ticket.id,
        bookingId: booking.id,
        meetingId: meeting.id,
        at: cairo(date, time),
        byAssistantId: asst1,
        method: "SCAN",
        clientScanId: `seed-${n.key}-m${idx + 1}`,
        undoneAt: null,
      });
    });
  }

  // ETB fixtures that are NOT on the roster (only PAID bookings are): S9 cancelled, one unpaid.
  addBooking(
    etb,
    {
      name: { ar: "مصطفى كمال", en: "Mostafa Kamal" },
      department: DEPT.CIVIL,
      phone: "01022200109",
    },
    "KM-2610-1CB8RK",
    "CANCELLED",
  );
  addBooking(
    etb,
    { name: { ar: "رامي سعيد", en: "Ramy Saeed" }, department: DEPT.ARCH, phone: "01122200115" },
    "KM-2610-5NP3YD",
    "PENDING_PAYMENT",
  );

  // The other sessions: generated, deterministic, real-looking names (never "Test Student 007").
  for (const code of ["RCD-2610-A", "SHD-2609-A", "STL-2611-A", "SAF-2610-X"]) {
    const session = sessionByCode.get(code) as SessionRec;
    const yymm = code.slice(4, 8);
    for (let i = 0; i < PAID[code]; i++) {
      const [fa, fe] = FIRST[(i * 7 + code.length) % FIRST.length];
      const [la, le] = LAST[(i * 3 + 5) % LAST.length];
      // The ended session's roster includes S4's second booking: the EXPIRED fixture.
      const expired = code === "SHD-2609-A" && i === 0;
      addBooking(
        session,
        {
          name: expired
            ? { ar: "يوسف طارق إبراهيم", en: "Youssef Tarek Ibrahim" }
            : { ar: `${fa} ${la}`, en: `${fe} ${le}` },
          department: DEPT_ORDER[i % DEPT_ORDER.length],
          phone: `010${String(10000000 + (hashSeed(code + i) % 89999999))}`, // 010 + 8 digits
        },
        expired ? "KM-2609-8PJ7DX" : `KM-${yymm}-${refTail()}`,
        "PAID",
        expired ? "EXPIRED" : "VALID",
      );
    }
  }

  return world;
}

// ── Fixtures: the QR payloads for every verdict (DUMMY_DATA §5) ─────────────────────────────────

export interface Fixtures {
  /** key → { label, payload } for the dev panel's "scan this" buttons and the tests. */
  [key: string]: { label: string; payload: string; meetingCode: string; expects: string };
}

/** The ETB meeting-2 door every fixture is scanned at. */
export const FIXTURE_DOOR = "mtg-ETB-2610-A-2";

export function buildFixtures(world: World): Fixtures {
  const byRef = (ref: string) => {
    const booking = world.bookings.find((b) => b.reference === ref) as BookingRec;
    return world.tickets.find((t) => t.bookingId === booking.id) as TicketRec;
  };
  const payloadOf = (ref: string) => ticketPayload(byRef(ref).id);
  const firstOf = (code: string) => {
    const session = world.sessions.find((s) => s.code === code) as SessionRec;
    const booking = world.bookings.find((b) => b.sessionId === session.id) as BookingRec;
    return world.tickets.find((t) => t.bookingId === booking.id) as TicketRec;
  };
  const s1 = payloadOf("KM-2610-7QX4PD");

  return {
    VALID: { label: "عمر عادل فتحي — مسموح", payload: s1, meetingCode: "ETB", expects: "VALID" },
    ALREADY_CHECKED_IN: {
      label: "مريم هاني يوسف — تم مسبقًا",
      payload: payloadOf("KM-2610-2DH5NC"),
      meetingCode: "ETB",
      expects: "ALREADY_CHECKED_IN",
    },
    MALFORMED: {
      label: "ليس رمز تذكرة",
      payload: "https://example.com",
      meetingCode: "ETB",
      expects: "MALFORMED",
    },
    INVALID_SIGNATURE: {
      label: "توقيع مُعدَّل",
      payload: `${s1.slice(0, -1)}${s1.endsWith("A") ? "B" : "A"}`,
      meetingCode: "ETB",
      expects: "INVALID_SIGNATURE",
    },
    NOT_FOUND: {
      label: "توقيع صحيح، تذكرة غير موجودة",
      payload: ticketPayload("00000000-0000-4000-8000-000000000000"),
      meetingCode: "ETB",
      expects: "NOT_FOUND",
    },
    NOT_PAID: {
      label: "حجز غير مدفوع",
      payload: payloadOf("KM-2610-5NP3YD"),
      meetingCode: "ETB",
      expects: "NOT_PAID",
    },
    CANCELLED: {
      label: "تذكرة ملغاة",
      payload: payloadOf("KM-2610-1CB8RK"),
      meetingCode: "ETB",
      expects: "CANCELLED",
    },
    EXPIRED: {
      label: "تذكرة منتهية (دورة انتهت)",
      payload: payloadOf("KM-2609-8PJ7DX"),
      meetingCode: "ETB",
      expects: "EXPIRED",
    },
    WRONG_SESSION: {
      label: "باب خطأ — تصميم خرساني",
      payload: ticketPayload(firstOf("RCD-2610-A").id),
      meetingCode: "ETB",
      expects: "WRONG_SESSION",
    },
    NO_MEETING_TODAY: {
      label: "دورة بعد أسابيع",
      payload: ticketPayload(firstOf("STL-2611-A").id),
      meetingCode: "ETB",
      expects: "NO_MEETING_TODAY",
    },
  };
}
