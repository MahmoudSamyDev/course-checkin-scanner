import { validatePassword } from "@/domain/password";
import { normalizePhone } from "@/domain/phone";
import { findAssistantByPhone } from "../db";
import { fail, ok } from "../respond";
import { revokeOtherDevices } from "../sessions";
import type { Route } from "../types";
import { authenticate, isErrorResponse } from "./guard";
import { toMe } from "./me";

/** `PATCH /assistant/me`, `POST /assistant/me/password`, `POST /assistant/me/avatar` (SCN-PRO-*). */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const invalid = (field: string, token: string) =>
  fail(422, "VALIDATION_FAILED", `${field} is invalid.`, { fields: { [field]: token } });

export const profileRoutes: Route[] = [
  {
    method: "patch",
    pattern: "/assistant/me",
    handler: (req) => {
      const caller = authenticate(req);
      if (isErrorResponse(caller)) return caller;
      const { assistant, deviceId } = caller;
      const body = (req.body ?? {}) as {
        email?: unknown;
        phone?: unknown;
        currentPassword?: unknown;
      };

      // The name is the centre's to change, never the assistant's (SCN-PRO-02).
      if ("fullName" in body || "name" in body) {
        return fail(403, "FORBIDDEN", "Your name is set by the centre.");
      }

      if ("phone" in body) {
        // The phone is the sign-in identity: the current password is required (SCN-PRO-03).
        if (
          typeof body.currentPassword !== "string" ||
          body.currentPassword !== assistant.password
        ) {
          return invalid("currentPassword", "INVALID");
        }
        const phone = typeof body.phone === "string" ? normalizePhone(body.phone) : null;
        if (!phone) return invalid("phone", "INVALID");

        const holder = findAssistantByPhone(phone);
        if (holder && holder.id !== assistant.id) {
          return fail(409, "PHONE_TAKEN", "That number belongs to another assistant.", {
            fields: { phone: "TAKEN" },
          });
        }
        assistant.phone = phone;
        revokeOtherDevices(assistant.id, deviceId); // SBR-14
      }

      if ("email" in body) {
        if (body.email === null || body.email === "") {
          assistant.email = null;
        } else if (typeof body.email === "string" && EMAIL.test(body.email)) {
          assistant.email = body.email;
        } else {
          return invalid("email", "INVALID");
        }
      }

      return ok(toMe(assistant));
    },
  },

  {
    method: "post",
    pattern: "/assistant/me/password",
    handler: (req) => {
      const caller = authenticate(req);
      if (isErrorResponse(caller)) return caller;
      const { assistant, deviceId } = caller;
      const body = (req.body ?? {}) as { currentPassword?: unknown; newPassword?: unknown };

      if (typeof body.currentPassword !== "string" || body.currentPassword !== assistant.password) {
        return invalid("currentPassword", "INVALID");
      }
      if (typeof body.newPassword !== "string") return invalid("newPassword", "REQUIRED");
      const issues = validatePassword(body.newPassword, assistant.phone);
      if (issues.length > 0) return invalid("newPassword", issues[0]);

      assistant.password = body.newPassword;
      revokeOtherDevices(assistant.id, deviceId); // SBR-14
      return ok({});
    },
  },

  {
    method: "post",
    pattern: "/assistant/me/avatar",
    handler: (req) => {
      const caller = authenticate(req);
      if (isErrorResponse(caller)) return caller;
      // A multipart upload. The mock does not store the file: it answers with the picked image's
      // own local URI, so a dev build shows the photo the assistant chose. Size/type rules are
      // the server's (SCN-PRO-04); the real API's are exercised in S11.
      const uri = localUriOf(req.body);
      if (!uri) return invalid("avatar", "REQUIRED");
      caller.assistant.avatarUrl = uri;
      return ok({ url: uri });
    },
  },

  {
    // Contract addition (SD-043): SCN-PRO-04's "Remove" action.
    method: "delete",
    pattern: "/assistant/me/avatar",
    handler: (req) => {
      const caller = authenticate(req);
      if (isErrorResponse(caller)) return caller;
      caller.assistant.avatarUrl = null;
      return ok({});
    },
  },
];

/** The `uri` of the first file part of a React Native `FormData`, if any. */
function localUriOf(body: unknown): string | null {
  const parts = (body as { getParts?: () => { uri?: unknown }[] } | null)?.getParts?.() ?? [];
  const uri = parts.find((p) => typeof p.uri === "string")?.uri;
  return typeof uri === "string" && uri.length > 0 ? uri : null;
}
