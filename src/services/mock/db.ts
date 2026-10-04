import { normalizePhone } from "@/domain/phone";
import type { Verdict } from "@/domain/verdict";
import { seedAssistants } from "./seed/assistants";
import type { SeedAssistant } from "./seed/assistants";
import { buildFixtures, buildWorld } from "./seed/world";
import type { Fixtures, World } from "./seed/world";

/**
 * The mock server's mutable state. Everything starts from the seed and `resetMockDb()` puts it
 * back, so tests and the dev panel's "reset" are deterministic (SMK-02).
 */
export interface MockAssistant extends SeedAssistant {
  /** The code that was just used, kept so a second use answers "already activated". */
  consumedActivationCode: string | null;
}

let assistants: MockAssistant[] = [];
let world: World = buildWorld();
let fixtures: Fixtures = buildFixtures(world);

/** SDR-03 — the SiteSettings the API reads. */
export const settings = {
  scanOpensBeforeMinutes: 60,
  scanClosesAfterMinutes: 30,
  undoWindowMinutes: 5,
};

/** `clientScanId` → the verdict first returned for it, per assistant and meeting (SBR-07). */
export const idempotency = new Map<string, Verdict>();
/** DEV accept-any-QR: raw QR content -> the ticket id it was mapped to (stable for the session). */
export const anyQrMap = new Map<string, string>();
let checkInSeq = 0;

/** Failed sign-ins per phone, as timestamps (ms, mock clock). 10 per hour (SRS §7.6). */
export const loginFailures = new Map<string, number[]>();
/** Wrong activation codes per phone. 5 wrong → locked for an hour (SBR-13). */
export const activationAttempts = new Map<string, { count: number; lockedUntil: number | null }>();
/** Activation tickets (5 min) → who they were issued to. */
export const activationTickets = new Map<
  string,
  { assistantId: string; device: unknown; expiresAt: number }
>();

export function getWorld(): World {
  return world;
}

export function getFixtures(): Fixtures {
  return fixtures;
}

export function nextCheckInId(): string {
  checkInSeq += 1;
  return `ci-${checkInSeq}`;
}

export function resetMockDb(): void {
  assistants = seedAssistants.map((a) => ({ ...a, consumedActivationCode: null }));
  world = buildWorld();
  fixtures = buildFixtures(world);
  idempotency.clear();
  anyQrMap.clear();
  checkInSeq = 0;
  loginFailures.clear();
  activationAttempts.clear();
  activationTickets.clear();
}
resetMockDb();

export function findAssistantById(id: string): MockAssistant | undefined {
  return assistants.find((a) => a.id === id);
}

/** Accepts any phone spelling the API would (national or E.164). */
export function findAssistantByPhone(phone: string): MockAssistant | undefined {
  const national = normalizePhone(phone);
  return national ? assistants.find((a) => a.phone === national) : undefined;
}

/** Dev-panel / test switch: the owner deactivates (or reactivates) an assistant (SAC-10). */
export function setAssistantActive(id: string, isActive: boolean): void {
  const a = findAssistantById(id);
  if (a) a.isActive = isActive;
}
