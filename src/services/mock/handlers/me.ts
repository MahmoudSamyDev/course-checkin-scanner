import type { Me } from "@/domain/assistant";
import { ok } from "../respond";
import { centre } from "../seed/assistants";
import type { MockAssistant } from "../db";
import type { Route } from "../types";
import { authenticate, isErrorResponse } from "./guard";

/** The public profile: never the password, the activation code or any mock bookkeeping. */
export function toMe(a: MockAssistant): Me {
  return {
    id: a.id,
    fullName: a.fullName,
    phone: a.phone,
    email: a.email,
    avatarUrl: a.avatarUrl,
    appAccess: a.appAccess,
    isActive: a.isActive,
    centre,
  };
}

export const meRoutes: Route[] = [
  {
    method: "get",
    pattern: "/assistant/me",
    handler: (req) => {
      const caller = authenticate(req);
      if (isErrorResponse(caller)) return caller;
      return ok(toMe(caller.assistant));
    },
  },
];
