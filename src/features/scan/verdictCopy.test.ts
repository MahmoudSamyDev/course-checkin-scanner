import { ar } from "@/i18n/messages/ar";
import { en } from "@/i18n/messages/en";
import { confirm, fixture, at, atDemoMoment, signInAsSara } from "@/services/mock/testkit";
import type { Verdict } from "@/domain/verdict";
import {
  ALL_REASON_CODES,
  describeBlocked,
  describeUnreachable,
  describeVerdict,
  localizedName,
} from "./verdictCopy";

beforeEach(async () => {
  await signInAsSara();
  atDemoMoment();
});

const verdictOf = async (key: string) => (await confirm(fixture(key))).body.data as Verdict;

describe("describeVerdict — the card says what DUMMY_DATA §6.2 says, from the server's real answer", () => {
  it("VALID: admitted — the student, their department, reference and meeting; no reason", async () => {
    const v = describeVerdict(await verdictOf("VALID"), "ar");
    expect(v).toEqual({
      outcome: "admitted",
      name: "عمر عادل فتحي",
      detail: "مدني · KM-2610-7QX4PD · اللقاء 2 من 4",
      reason: undefined,
    });
  });

  it("VALID in English", async () => {
    const v = describeVerdict(await verdictOf("VALID"), "en");
    expect(v).toMatchObject({
      name: "Omar Adel Fathy",
      detail: "Civil · KM-2610-7QX4PD · Meeting 2 of 4",
    });
  });

  it("ALREADY_CHECKED_IN: the first time and who recorded it", async () => {
    const v = describeVerdict(await verdictOf("ALREADY_CHECKED_IN"), "ar");
    expect(v.outcome).toBe("already");
    expect(v.name).toBe("مريم هاني يوسف");
    expect(v.reason).toBe("سُجِّل الحضور 10:01 ص بواسطة سارة محمود عبد الرحمن");
    expect(describeVerdict(await verdictOf("ALREADY_CHECKED_IN"), "en").reason).toBe(
      "Checked in at 10:01 AM by Sara Mahmoud",
    );
  });

  it("WRONG_SESSION names the right course and when — in plain words", async () => {
    const v = describeVerdict(await verdictOf("WRONG_SESSION"), "ar");
    expect(v.outcome).toBe("refused");
    expect(v.reason).toBe(
      "باب خطأ — هذه التذكرة لدورة التصميم الخرساني — ECP 203، الثلاثاء 27 أكتوبر 6:00 م",
    );
    expect(describeVerdict(await verdictOf("WRONG_SESSION"), "en").reason).toBe(
      "Wrong door — this ticket is for RC Design — ECP 203, Tue 27 Oct at 6:00 PM",
    );
  });

  it.each([
    ["MALFORMED", "هذا ليس رمز تذكرة"],
    ["INVALID_SIGNATURE", "هذا الرمز غير صحيح — لم يصدر منّا"],
    ["NOT_FOUND", "لا توجد تذكرة بهذا الرمز"],
    ["NOT_PAID", "هذا الحجز غير مدفوع"],
    ["CANCELLED", "هذه التذكرة ملغاة"],
    ["EXPIRED", "انتهت صلاحية هذه التذكرة"],
    ["NO_MEETING_TODAY", "لا يوجد لقاء اليوم لهذه التذكرة"],
  ])("%s → %s (refused)", async (key, sentence) => {
    const v = describeVerdict(await verdictOf(key), "ar");
    expect(v.outcome).toBe("refused");
    expect(v.reason).toBe(sentence);
  });

  it("WINDOW_CLOSED: the door is not open — and nothing about the student", async () => {
    at("15:30");
    const v = describeVerdict(await verdictOf("VALID"), "ar");
    expect(v).toEqual({
      outcome: "refused",
      name: undefined,
      detail: undefined,
      reason: "المسح غير مفتوح لهذا اللقاء",
    });
  });

  it.each(["MALFORMED", "INVALID_SIGNATURE", "NOT_FOUND"])(
    "%s shows no name and no detail at all",
    async (key) => {
      const v = describeVerdict(await verdictOf(key), "ar");
      expect(v.name).toBeUndefined();
      expect(v.detail).toBeUndefined();
    },
  );

  it("a refusal never shows the meeting label (only an admission or 'already' belongs to a meeting)", async () => {
    const v = describeVerdict(await verdictOf("NOT_PAID"), "ar");
    expect(v.detail).toBe("معماري · KM-2610-5NP3YD");
    expect(v.detail).not.toMatch(/اللقاء/);
  });

  it("never shows a code or the word 'error' (SCN-SCAN-08, DESIGN_SYSTEM §9)", async () => {
    for (const key of [
      "MALFORMED",
      "INVALID_SIGNATURE",
      "NOT_FOUND",
      "NOT_PAID",
      "CANCELLED",
      "EXPIRED",
      "WRONG_SESSION",
      "NO_MEETING_TODAY",
    ]) {
      for (const locale of ["ar", "en"] as const) {
        const text = JSON.stringify(describeVerdict(await verdictOf(key), locale));
        expect(text).not.toMatch(/[A-Z]{3,}_[A-Z]{3,}|خطأ ما|عذرًا|!/);
      }
    }
  });
});

describe("the other two cards", () => {
  it("unreachable: the student is NOT checked in", () => {
    expect(describeUnreachable("ar")).toEqual({
      outcome: "unreachable",
      reason: "لم نتمكن من الوصول للسيرفر — لم يُسجَّل حضور الطالب بعد",
    });
    expect(describeUnreachable("en").reason).toBe(
      "Couldn't reach the server — the student is not checked in yet",
    );
  });

  it("blocked: the session is over", () => {
    expect(describeBlocked("ASSISTANT_INACTIVE", "ar").reason).toBe(
      "تم إلغاء صلاحيتك — تواصل مع المركز",
    );
    expect(describeBlocked("DEVICE_REVOKED", "ar").reason).toBe("تم تسجيل خروج هذا الجهاز");
    expect(describeBlocked("DEVICE_REVOKED", "en").outcome).toBe("refused");
  });
});

describe("coverage of the contract", () => {
  it("every reason code has a sentence in BOTH languages", () => {
    for (const code of ALL_REASON_CODES) {
      const key = `reason.${code}` as keyof typeof ar;
      expect(ar[key]).toBeTruthy();
      expect(en[key]).toBeTruthy();
    }
    expect(ar["reason.UNREACHABLE"]).toBeTruthy();
    expect(en["reason.UNREACHABLE"]).toBeTruthy();
  });

  it("Arabic reason sentences never address the assistant as the culprit and never use 'sorry'", () => {
    for (const code of ALL_REASON_CODES) {
      const sentence = ar[`reason.${code}` as keyof typeof ar];
      expect(sentence).not.toMatch(/عذرًا|أنت لا تستطيع|خطأ ما/);
    }
  });
});

describe("localizedName", () => {
  it("falls back to Arabic when there is no English name", () => {
    expect(localizedName({ ar: "أحمد رضا جلال", en: null }, "en")).toBe("أحمد رضا جلال");
    expect(localizedName({ ar: "عمر", en: "Omar" }, "en")).toBe("Omar");
    expect(localizedName({ ar: "عمر", en: "Omar" }, "ar")).toBe("عمر");
  });
});
