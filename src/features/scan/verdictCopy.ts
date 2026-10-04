import type { VerdictOutcome } from "@/components/scan/VerdictCard";
import type { LocalizedName } from "@/domain/session";
import type { BlockingCode, Verdict, VerdictCode } from "@/domain/verdict";
import { getLocale, t } from "@/i18n";
import type { Locale, MessageKey } from "@/i18n";
import { formatClock12, formatDay, formatMeetingLabel } from "@/i18n/format";

/**
 * Verdict → what the card says (SCN-SCAN-07/08, DUMMY_DATA §6). A pure function over the server's
 * answer: the word is fixed per outcome, the reason is a plain sentence about what the assistant
 * should do — never a code, never "error" — and nothing is shown that the server did not send.
 */
export interface VerdictView {
  outcome: VerdictOutcome;
  name?: string;
  /** Department · reference · meeting n of m. */
  detail?: string;
  /** The reason sentence (refused) or "recorded at … by …" (already). */
  reason?: string;
}

/** A name in the active language; English falls back to Arabic (some students have no English). */
export function localizedName(name: LocalizedName, locale: Locale = getLocale()): string {
  return locale === "en" && name.en ? name.en : name.ar;
}

const OUTCOME: Record<Verdict["kind"], VerdictOutcome> = {
  ADMITTED: "admitted",
  ALREADY: "already",
  REJECTED: "refused",
};

function reasonFor(verdict: Verdict, locale: Locale): string | undefined {
  const code = verdict.code;
  if (code === "VALID") return undefined;

  if (code === "ALREADY_CHECKED_IN" && verdict.first) {
    return t(
      "reason.ALREADY_CHECKED_IN",
      {
        time: formatClock12(Date.parse(verdict.first.at), locale),
        assistant: locale === "en" ? verdict.first.by.en : verdict.first.by.ar,
      },
      locale,
    );
  }

  if (code === "WRONG_SESSION" && verdict.correct) {
    const startsAt = Date.parse(verdict.correct.startsAt);
    return t(
      "reason.WRONG_SESSION",
      {
        course: locale === "en" ? verdict.correct.course.en : verdict.correct.course.ar,
        day: formatDay(startsAt, locale),
        time: formatClock12(startsAt, locale),
      },
      locale,
    );
  }

  return t(`reason.${code}` as MessageKey, undefined, locale);
}

export function describeVerdict(verdict: Verdict, locale: Locale = getLocale()): VerdictView {
  const parts: string[] = [];
  if (verdict.student) {
    parts.push(locale === "en" ? verdict.student.department.en : verdict.student.department.ar);
    parts.push(verdict.student.reference);
  }
  if (
    verdict.student &&
    verdict.meeting &&
    (verdict.kind === "ADMITTED" || verdict.kind === "ALREADY")
  ) {
    parts.push(formatMeetingLabel(verdict.meeting.number, verdict.meeting.count, locale));
  }

  return {
    outcome: OUTCOME[verdict.kind],
    name: verdict.student ? localizedName(verdict.student.name, locale) : undefined,
    detail: parts.length > 0 ? parts.join(" · ") : undefined,
    reason: reasonFor(verdict, locale),
  };
}

/** The server could not be reached mid-scan: the student is NOT checked in (SNFR-REL-01). */
export function describeUnreachable(locale: Locale = getLocale()): VerdictView {
  return { outcome: "unreachable", reason: t("reason.UNREACHABLE", undefined, locale) };
}

/** Rows 1–2 of §7.4: the session is over. The card says so, then the app signs out. */
export function describeBlocked(code: BlockingCode, locale: Locale = getLocale()): VerdictView {
  return { outcome: "refused", reason: t(`reason.${code}` as MessageKey, undefined, locale) };
}

/** Exhaustiveness helper: every verdict code the contract can return has a sentence in both languages. */
export const ALL_REASON_CODES: readonly (VerdictCode | BlockingCode)[] = [
  "MALFORMED",
  "INVALID_SIGNATURE",
  "NOT_FOUND",
  "NOT_PAID",
  "CANCELLED",
  "EXPIRED",
  "WRONG_SESSION",
  "NO_MEETING_TODAY",
  "ALREADY_CHECKED_IN",
  "WINDOW_CLOSED",
  "ASSISTANT_INACTIVE",
  "DEVICE_REVOKED",
];
