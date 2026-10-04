import { normalizeActivationCode, ACTIVATION_CODE_LENGTH } from "@/domain/activation";
import type { ActivateRequest, LoginRequest, SetPasswordRequest } from "@/domain/auth";
import { validatePassword } from "@/domain/password";
import { normalizePhone } from "@/domain/phone";
import { mockNow } from "../controls";
import {
  activationAttempts,
  activationTickets,
  findAssistantById,
  findAssistantByPhone,
  loginFailures,
} from "../db";
import { fail, ok } from "../respond";
import {
  issueTokens,
  revokeRefreshTokensFor,
  revokeRefreshTokensForDevice,
  rotateRefreshToken,
} from "../sessions";
import type { Route } from "../types";
import { authenticate, isErrorResponse } from "./guard";
import { toMe } from "./me";

/**
 * `/assistant/auth/*` — SRS §7.3 and the rules of SCN-AUTH-01…08, SBR-13…15. The numbers
 * (10 sign-ins/hour, 5 activation attempts, 5-minute ticket) are the SRS's own. Rule checks use
 * the same pure functions as the app (`@/domain`), so the two cannot drift.
 *
 * Validation failures carry machine tokens in `fields` (`INVALID`, `EXPIRED`, `LENGTH`…): the
 * client owns the wording, in both languages.
 */

const HOUR = 60 * 60 * 1000;
const LOGIN_FAILURES_PER_HOUR = 10;
const ACTIVATION_ATTEMPTS = 5;
const TICKET_MS = 5 * 60 * 1000;

let ticketCounter = 0;

function deviceIdOf(body: { device?: { deviceId?: unknown } }): string {
  const id = body.device?.deviceId;
  return typeof id === "string" && id ? id : "unknown-device";
}

const invalid = (field: string, token: string) =>
  fail(422, "VALIDATION_FAILED", `${field} is invalid.`, { fields: { [field]: token } });

export const authRoutes: Route[] = [
  {
    method: "post",
    pattern: "/assistant/auth/login",
    handler: (req) => {
      const body = (req.body ?? {}) as Partial<LoginRequest>;
      const phone = typeof body.phone === "string" ? normalizePhone(body.phone) : null;
      if (!phone) return invalid("phone", "INVALID");
      if (typeof body.password !== "string" || body.password.length === 0) {
        return invalid("password", "REQUIRED");
      }

      const now = mockNow();
      const recent = (loginFailures.get(phone) ?? []).filter((t) => now - t < HOUR);
      if (recent.length >= LOGIN_FAILURES_PER_HOUR) {
        return fail(429, "RATE_LIMITED", "Too many attempts.", {
          retryAfterSeconds: Math.ceil((recent[0] + HOUR - now) / 1000),
        });
      }

      const assistant = findAssistantByPhone(phone);
      if (!assistant || assistant.password === null || assistant.password !== body.password) {
        loginFailures.set(phone, [...recent, now]);
        // One generic answer: never reveals whether the account exists (SCN-AUTH-07).
        return fail(401, "UNAUTHENTICATED", "Wrong phone number or password.");
      }

      // The password was right, so telling them the access was removed leaks nothing.
      if (!assistant.isActive || assistant.appAccess !== "ACTIVE") {
        return fail(403, "ASSISTANT_INACTIVE", "This account has no access.");
      }

      loginFailures.delete(phone);
      return ok({ ...issueTokens(assistant.id, deviceIdOf(body)), assistant: toMe(assistant) });
    },
  },

  {
    method: "post",
    pattern: "/assistant/auth/activate",
    handler: (req) => {
      const body = (req.body ?? {}) as Partial<ActivateRequest>;
      const phone = typeof body.phone === "string" ? normalizePhone(body.phone) : null;
      if (!phone) return invalid("phone", "INVALID");
      const code = typeof body.code === "string" ? normalizeActivationCode(body.code) : "";
      if (code.length !== ACTIVATION_CODE_LENGTH) return invalid("code", "INCOMPLETE");

      const now = mockNow();
      let state = activationAttempts.get(phone) ?? { count: 0, lockedUntil: null };
      if (state.lockedUntil !== null) {
        if (now < state.lockedUntil) {
          return fail(429, "RATE_LIMITED", "Activation is locked.", {
            retryAfterSeconds: Math.ceil((state.lockedUntil - now) / 1000),
          });
        }
        state = { count: 0, lockedUntil: null }; // the hour is up: start counting again
      }

      const assistant = findAssistantByPhone(phone);

      // Someone holding the (now spent) code learns it has already been used (SBR-13).
      if (assistant && assistant.consumedActivationCode === code) {
        return fail(409, "CONFLICT", "This account is already active.");
      }

      if (assistant && assistant.isActive && assistant.activationCode === code) {
        if (assistant.activationExpiresAt && now > Date.parse(assistant.activationExpiresAt)) {
          return invalid("code", "EXPIRED");
        }
        activationAttempts.delete(phone);
        ticketCounter += 1;
        const activationTicket = `ticket-${ticketCounter}`;
        activationTickets.set(activationTicket, {
          assistantId: assistant.id,
          device: body.device,
          expiresAt: now + TICKET_MS,
        });
        return ok({ activationTicket });
      }

      // Wrong — and the same answer whether or not the phone exists.
      const count = state.count + 1;
      activationAttempts.set(phone, {
        count,
        lockedUntil: count >= ACTIVATION_ATTEMPTS ? now + HOUR : null,
      });
      return fail(422, "VALIDATION_FAILED", "The code is not valid.", {
        fields: { code: "INVALID" },
        attemptsRemaining: Math.max(0, ACTIVATION_ATTEMPTS - count),
      });
    },
  },

  {
    method: "post",
    pattern: "/assistant/auth/set-password",
    handler: (req) => {
      const body = (req.body ?? {}) as Partial<SetPasswordRequest>;
      const ticket =
        typeof body.activationTicket === "string"
          ? activationTickets.get(body.activationTicket)
          : undefined;
      if (!ticket || mockNow() > ticket.expiresAt) return invalid("activationTicket", "EXPIRED");

      const assistant = findAssistantById(ticket.assistantId);
      if (!assistant) return invalid("activationTicket", "EXPIRED");

      if (typeof body.password !== "string") return invalid("password", "REQUIRED");
      const issues = validatePassword(body.password, assistant.phone);
      if (issues.length > 0) return invalid("password", issues[0]);

      assistant.password = body.password;
      assistant.appAccess = "ACTIVE";
      assistant.consumedActivationCode = assistant.activationCode;
      assistant.activationCode = null;
      activationTickets.delete(body.activationTicket as string);

      const deviceId = deviceIdOf({ device: ticket.device as { deviceId?: unknown } });
      return ok({ ...issueTokens(assistant.id, deviceId), assistant: toMe(assistant) });
    },
  },

  {
    method: "post",
    pattern: "/assistant/auth/refresh",
    handler: (req) => {
      const token = (req.body as { refreshToken?: unknown } | null)?.refreshToken;
      const rotated = typeof token === "string" ? rotateRefreshToken(token) : null;
      if (rotated === "revoked") return fail(403, "DEVICE_REVOKED", "This device was signed out.");
      if (!rotated) return fail(401, "UNAUTHENTICATED", "Your session has expired.");

      const who = findAssistantById(rotated.assistantId);
      if (!who || !who.isActive || who.appAccess !== "ACTIVE") {
        return fail(403, "ASSISTANT_INACTIVE", "This account has no access.");
      }
      return ok({ accessToken: rotated.accessToken, refreshToken: rotated.refreshToken });
    },
  },

  {
    method: "post",
    pattern: "/assistant/auth/logout",
    handler: (req) => {
      const caller = authenticate(req);
      if (isErrorResponse(caller)) return caller;
      revokeRefreshTokensForDevice(caller.assistant.id, caller.deviceId);
      return ok({});
    },
  },

  {
    method: "post",
    pattern: "/assistant/auth/logout-all",
    handler: (req) => {
      const caller = authenticate(req);
      if (isErrorResponse(caller)) return caller;
      revokeRefreshTokensFor(caller.assistant.id);
      return ok({});
    },
  },
];
