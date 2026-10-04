import { chosenDoorClosed, resolveDoor } from "./door";
import type { ActiveMeeting } from "./session";

const m = (id: string) => ({ id }) as ActiveMeeting;
const a = m("a");
const b = m("b");

describe("resolveDoor", () => {
  it("no open meeting → none", () => expect(resolveDoor([], null)).toEqual({ kind: "none" }));
  it("one open meeting is the door, chosen or not", () => {
    expect(resolveDoor([a], null)).toEqual({ kind: "single", meeting: a });
    expect(resolveDoor([a], "zzz")).toEqual({ kind: "single", meeting: a });
  });
  it("two open and nothing chosen → the assistant must choose", () => {
    expect(resolveDoor([a, b], null)).toEqual({ kind: "choose", options: [a, b] });
  });
  it("two open and a valid choice → that door, with the other available", () => {
    expect(resolveDoor([a, b], "b")).toEqual({ kind: "chosen", meeting: b, others: [a] });
  });
  it("a stale choice is ignored", () => {
    expect(resolveDoor([a, b], "gone").kind).toBe("choose");
  });
});

describe("chosenDoorClosed", () => {
  it("only when a choice exists and is no longer open", () => {
    expect(chosenDoorClosed([a], null)).toBe(false);
    expect(chosenDoorClosed([a], "a")).toBe(false);
    expect(chosenDoorClosed([a], "b")).toBe(true);
    expect(chosenDoorClosed([], "a")).toBe(true);
  });
});
