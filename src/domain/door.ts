import type { ActiveMeeting } from "./session";

/**
 * Which door is the assistant working (SBR-03/04, SCN-HOME-07). One open meeting is the door.
 * Two or more: the assistant chooses, and the choice sticks while that window stays open.
 */
export type DoorChoice =
  | { kind: "none" }
  | { kind: "single"; meeting: ActiveMeeting }
  | { kind: "chosen"; meeting: ActiveMeeting; others: ActiveMeeting[] }
  | { kind: "choose"; options: ActiveMeeting[] };

export function resolveDoor(open: readonly ActiveMeeting[], chosenId: string | null): DoorChoice {
  if (open.length === 0) return { kind: "none" };
  if (open.length === 1) return { kind: "single", meeting: open[0] };
  const chosen = open.find((m) => m.id === chosenId);
  if (chosen) return { kind: "chosen", meeting: chosen, others: open.filter((m) => m !== chosen) };
  return { kind: "choose", options: [...open] };
}

/** A previously chosen door whose window is no longer open (SCN-HOME-08). */
export function chosenDoorClosed(open: readonly ActiveMeeting[], chosenId: string | null): boolean {
  return chosenId !== null && !open.some((m) => m.id === chosenId);
}
