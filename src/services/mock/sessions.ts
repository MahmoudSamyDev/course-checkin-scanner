import type { SeedAssistant } from "./seed/assistants";
import { seedAssistants } from "./seed/assistants";

/**
 * The mock server's token bookkeeping: which assistant a bearer token belongs to, whether it
 * has expired, and which refresh tokens are still valid (they rotate on every use — SBR-15).
 */
interface TokenRecord {
  assistantId: string;
  expired: boolean;
}

const access = new Map<string, TokenRecord>();
const refresh = new Map<string, string>(); // refreshToken → assistantId
let counter = 0;

export function findAssistantById(id: string): SeedAssistant | undefined {
  return seedAssistants.find((a) => a.id === id);
}

export function issueTokens(assistantId: string): { accessToken: string; refreshToken: string } {
  counter += 1;
  const accessToken = `mock-access-${assistantId}-${counter}`;
  const refreshToken = `mock-refresh-${assistantId}-${counter}`;
  access.set(accessToken, { assistantId, expired: false });
  refresh.set(refreshToken, assistantId);
  return { accessToken, refreshToken };
}

/** The assistant a valid (known, unexpired) access token belongs to. */
export function resolveAccessToken(token: string | null): SeedAssistant | "expired" | null {
  if (!token) return null;
  const record = access.get(token);
  if (!record) return null;
  if (record.expired) return "expired";
  return findAssistantById(record.assistantId) ?? null;
}

/** Rotate: the old refresh token is spent whether or not it was valid. */
export function rotateRefreshToken(
  token: string,
): { accessToken: string; refreshToken: string; assistantId: string } | null {
  const assistantId = refresh.get(token);
  refresh.delete(token);
  if (!assistantId) return null;
  return { ...issueTokens(assistantId), assistantId };
}

export function revokeRefreshTokensFor(assistantId: string): void {
  for (const [token, id] of refresh) if (id === assistantId) refresh.delete(token);
}

/** Dev/test switch: every issued access token now answers 401, forcing the refresh path. */
export function expireAllAccessTokens(): void {
  for (const record of access.values()) record.expired = true;
}

export function resetMockSessions(): void {
  access.clear();
  refresh.clear();
  counter = 0;
}
