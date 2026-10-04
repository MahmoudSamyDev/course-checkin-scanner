import type { Me } from "@/domain/assistant";
import { fail, ok } from "../respond";
import { centre } from "../seed/assistants";
import { resolveAccessToken } from "../sessions";
import type { Route } from "../types";

export const meRoutes: Route[] = [
  {
    method: "get",
    pattern: "/assistant/me",
    handler: (req) => {
      const who = resolveAccessToken(req.bearer);
      if (who === null || who === "expired") {
        return fail(401, "UNAUTHENTICATED", "Sign in again.");
      }
      if (!who.isActive || who.appAccess !== "ACTIVE") {
        return fail(403, "ASSISTANT_INACTIVE", "This account has no access.");
      }

      const { password: _p, activationCode: _c, ...assistant } = who;
      const me: Me = { ...assistant, centre };
      return ok(me);
    },
  },
];
