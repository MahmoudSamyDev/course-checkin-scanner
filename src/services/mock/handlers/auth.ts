import { fail, ok } from "../respond";
import { findAssistantById, rotateRefreshToken } from "../sessions";
import type { Route } from "../types";

/** `/assistant/auth/*`. S2 carries refresh (the client needs it); S3 adds the rest. */
export const authRoutes: Route[] = [
  {
    method: "post",
    pattern: "/assistant/auth/refresh",
    handler: (req) => {
      const token = (req.body as { refreshToken?: unknown } | null)?.refreshToken;
      const rotated = typeof token === "string" ? rotateRefreshToken(token) : null;
      if (!rotated) return fail(401, "UNAUTHENTICATED", "Your session has expired.");

      const who = findAssistantById(rotated.assistantId);
      if (!who || !who.isActive || who.appAccess !== "ACTIVE") {
        return fail(403, "ASSISTANT_INACTIVE", "This account has no access.");
      }
      return ok({ accessToken: rotated.accessToken, refreshToken: rotated.refreshToken });
    },
  },
];
