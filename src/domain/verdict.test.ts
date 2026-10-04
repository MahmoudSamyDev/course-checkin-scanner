import { decideVerdict, isTicketPayloadShape, parseTicketPayload, verdictKind } from "./verdict";
import type { BlockingCode, VerdictCode, VerdictFacts } from "./verdict";

/** Every fact in the "all good" position: the happy path (row 12, `VALID`). */
const GOOD: VerdictFacts = {
  shapeValid: true,
  assistantActive: true,
  deviceRevoked: false,
  windowOpen: true,
  signatureValid: true,
  ticketFound: true,
  bookingStatus: "PAID",
  ticketStatus: "VALID",
  sameSession: true,
  otherSessionHasUpcomingMeeting: false,
  alreadyCheckedIn: false,
};

/** SRS §7.4, in order. Each row = the smallest change to GOOD that triggers it, and its code. */
const ROWS: {
  row: number;
  name: string;
  break: Partial<VerdictFacts>;
  code: VerdictCode | BlockingCode;
  field: string;
}[] = [
  {
    row: 0,
    name: "payload shape wrong",
    break: { shapeValid: false },
    code: "MALFORMED",
    field: "shape",
  },
  {
    row: 1,
    name: "assistant inactive",
    break: { assistantActive: false },
    code: "ASSISTANT_INACTIVE",
    field: "assistant",
  },
  {
    row: 2,
    name: "device revoked",
    break: { deviceRevoked: true },
    code: "DEVICE_REVOKED",
    field: "device",
  },
  {
    row: 3,
    name: "window not open",
    break: { windowOpen: false },
    code: "WINDOW_CLOSED",
    field: "window",
  },
  {
    row: 4,
    name: "signature fails",
    break: { signatureValid: false },
    code: "INVALID_SIGNATURE",
    field: "signature",
  },
  {
    row: 5,
    name: "ticket not found",
    break: { ticketFound: false },
    code: "NOT_FOUND",
    field: "found",
  },
  {
    row: 6,
    name: "booking pending payment",
    break: { bookingStatus: "PENDING_PAYMENT" },
    code: "NOT_PAID",
    field: "booking",
  },
  {
    row: 7,
    name: "booking cancelled",
    break: { bookingStatus: "CANCELLED" },
    code: "CANCELLED",
    field: "booking",
  },
  {
    row: 7,
    name: "booking refunded",
    break: { bookingStatus: "REFUNDED" },
    code: "CANCELLED",
    field: "booking",
  },
  {
    row: 7,
    name: "ticket cancelled",
    break: { ticketStatus: "CANCELLED" },
    code: "CANCELLED",
    field: "ticket",
  },
  {
    row: 8,
    name: "ticket expired",
    break: { ticketStatus: "EXPIRED" },
    code: "EXPIRED",
    field: "ticket",
  },
  {
    row: 9,
    name: "another session, its meeting is near",
    break: { sameSession: false, otherSessionHasUpcomingMeeting: true },
    code: "WRONG_SESSION",
    field: "session",
  },
  {
    row: 10,
    name: "another session, nothing near",
    break: { sameSession: false },
    code: "NO_MEETING_TODAY",
    field: "session",
  },
  {
    row: 11,
    name: "already checked in",
    break: { alreadyCheckedIn: true },
    code: "ALREADY_CHECKED_IN",
    field: "already",
  },
];

describe("decideVerdict — SRS §7.4", () => {
  it("row 12: every check passes → VALID", () => {
    expect(decideVerdict(GOOD)).toBe("VALID");
  });

  describe("each row on its own", () => {
    it.each(ROWS)("row $row — $name → $code", ({ break: change, code }) => {
      expect(decideVerdict({ ...GOOD, ...change })).toBe(code);
    });
  });

  describe("the order: when two rows apply, the earlier one wins", () => {
    // Pairs on the same underlying fact (e.g. two booking statuses) cannot both be true.
    const pairs = ROWS.flatMap((a, i) =>
      ROWS.slice(i + 1)
        .filter((b) => b.field !== a.field && b.row > a.row)
        .map((b) => [a, b] as const),
    );

    it("covers a meaningful number of combinations", () => {
      expect(pairs.length).toBeGreaterThan(50);
    });

    it.each(
      pairs.map(
        ([a, b]) => [`row ${a.row} (${a.name}) before row ${b.row} (${b.name})`, a, b] as const,
      ),
    )("%s", (_label, a, b) => {
      expect(decideVerdict({ ...GOOD, ...a.break, ...b.break })).toBe(a.code);
    });
  });

  it("everything wrong at once is MALFORMED (row 0 beats all)", () => {
    const worst: VerdictFacts = {
      shapeValid: false,
      assistantActive: false,
      deviceRevoked: true,
      windowOpen: false,
      signatureValid: false,
      ticketFound: false,
      bookingStatus: "CANCELLED",
      ticketStatus: "EXPIRED",
      sameSession: false,
      otherSessionHasUpcomingMeeting: false,
      alreadyCheckedIn: true,
    };
    expect(decideVerdict(worst)).toBe("MALFORMED");
  });

  describe("the cases that are easy to get wrong", () => {
    it("a closed window beats a forged signature — the door is simply not open", () => {
      expect(decideVerdict({ ...GOOD, windowOpen: false, signatureValid: false })).toBe(
        "WINDOW_CLOSED",
      );
    });

    it("a forged signature is INVALID_SIGNATURE even if the id happens to exist", () => {
      expect(decideVerdict({ ...GOOD, signatureValid: false, ticketFound: true })).toBe(
        "INVALID_SIGNATURE",
      );
    });

    it("an unpaid booking is refused even when it is also another session's ticket", () => {
      expect(decideVerdict({ ...GOOD, bookingStatus: "PENDING_PAYMENT", sameSession: false })).toBe(
        "NOT_PAID",
      );
    });

    it("a cancelled ticket for the wrong session says CANCELLED, not WRONG_SESSION", () => {
      expect(
        decideVerdict({
          ...GOOD,
          ticketStatus: "CANCELLED",
          sameSession: false,
          otherSessionHasUpcomingMeeting: true,
        }),
      ).toBe("CANCELLED");
    });

    it("an expired ticket (its session ended) says EXPIRED before it can say wrong door", () => {
      expect(decideVerdict({ ...GOOD, ticketStatus: "EXPIRED", sameSession: false })).toBe(
        "EXPIRED",
      );
    });

    it("an already-checked-in ticket from another session is the wrong door, not 'already'", () => {
      expect(
        decideVerdict({
          ...GOOD,
          sameSession: false,
          otherSessionHasUpcomingMeeting: true,
          alreadyCheckedIn: true,
        }),
      ).toBe("WRONG_SESSION");
    });

    it("a CHECKED_IN ticket status alone is not a refusal — 'already' is decided by the meeting's record (BR-10)", () => {
      // The same ticket may still be admitted to meeting 3 after attending meeting 2.
      expect(decideVerdict({ ...GOOD, ticketStatus: "CHECKED_IN", alreadyCheckedIn: false })).toBe(
        "VALID",
      );
      expect(decideVerdict({ ...GOOD, ticketStatus: "CHECKED_IN", alreadyCheckedIn: true })).toBe(
        "ALREADY_CHECKED_IN",
      );
    });
  });
});

describe("verdictKind — the three outcomes the assistant sees (SCN-SCAN-07)", () => {
  it.each<[VerdictCode, string]>([
    ["VALID", "ADMITTED"],
    ["ALREADY_CHECKED_IN", "ALREADY"],
    ["MALFORMED", "REJECTED"],
    ["WINDOW_CLOSED", "REJECTED"],
    ["INVALID_SIGNATURE", "REJECTED"],
    ["NOT_FOUND", "REJECTED"],
    ["NOT_PAID", "REJECTED"],
    ["CANCELLED", "REJECTED"],
    ["EXPIRED", "REJECTED"],
    ["WRONG_SESSION", "REJECTED"],
    ["NO_MEETING_TODAY", "REJECTED"],
  ])("%s → %s", (code, kind) => {
    expect(verdictKind(code)).toBe(kind);
  });
});

describe("the ticket payload (SCN-SCAN-05)", () => {
  const ID = "3f6c1a2e-7b4d-4c8a-9e21-0a5b6c7d8e9f";
  const SIG = "k9PzQ2mNvB7xYtR4sWcJdLhF1uAeGo8Ti3pXyZq";

  it("accepts TKT1.{uuid}.{base64url}", () => {
    expect(parseTicketPayload(`TKT1.${ID}.${SIG}`)).toEqual({ ticketId: ID, signature: SIG });
  });

  it("accepts base64url's - and _", () => {
    expect(isTicketPayloadShape(`TKT1.${ID}.abc-def_ghi-jkl_mno-pqr`)).toBe(true);
  });

  it.each([
    ["", "empty"],
    ["https://example.com", "a URL — the common case: any other QR code"],
    ["hello", "plain text"],
    [`TKT2.${ID}.${SIG}`, "another version prefix"],
    [`tkt1.${ID}.${SIG}`, "wrong case"],
    [`TKT1.${ID}`, "no signature"],
    [`TKT1.${ID}.short`, "signature too short"],
    [`TKT1.${ID.slice(1)}.${SIG}`, "id too short"],
    [`TKT1.${ID}.${SIG}.extra`, "extra segment"],
    [`TKT1.${ID}.${SIG}+/=`, "standard base64 characters, not base64url"],
    [` TKT1.${ID}.${SIG}`, "leading space"],
    [`TKT1.${ID}.${SIG}\n`, "trailing newline"],
    [`TKT1.${"z".repeat(36)}.${SIG}`, "id not hex"],
  ])("rejects %j (%s)", (payload) => {
    expect(isTicketPayloadShape(payload)).toBe(false);
    expect(parseTicketPayload(payload)).toBeNull();
  });

  it("a payload that fails the shape check never needs the network: it is MALFORMED", () => {
    expect(
      decideVerdict({ ...GOOD, shapeValid: isTicketPayloadShape("https://example.com") }),
    ).toBe("MALFORMED");
  });
});
