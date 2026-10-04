import { authRoutes } from "./handlers/auth";
import { checkinRoutes } from "./handlers/checkin";
import { meRoutes } from "./handlers/me";
import { profileRoutes } from "./handlers/profile";
import type { Route } from "./types";

/**
 * Every endpoint of SRS §7.3 is registered here as it is built: `me` in S2, auth in S3,
 * `checkin/*` and the rest of `assistant/me*` in S5. A request nobody handles is a 404, like a
 * path the real API does not have.
 */
export const routes: Route[] = [...authRoutes, ...meRoutes, ...profileRoutes, ...checkinRoutes];

function toRegex(pattern: string): RegExp {
  const source = pattern.replace(/:[A-Za-z]+/g, "([^/]+)");
  return new RegExp(`^${source}$`);
}

export function matchRoute(
  method: string,
  path: string,
): { route: Route; pathParams: Record<string, string> } | null {
  for (const route of routes) {
    if (route.method !== method) continue;
    const m = toRegex(route.pattern).exec(path);
    if (!m) continue;
    const names = [...route.pattern.matchAll(/:([A-Za-z]+)/g)].map((x) => x[1]);
    const pathParams: Record<string, string> = {};
    names.forEach((name, i) => {
      pathParams[name] = decodeURIComponent(m[i + 1]);
    });
    return { route, pathParams };
  }
  return null;
}
