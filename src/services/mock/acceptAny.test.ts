import { mockControls } from "./index";
import { ETB_DOOR, fixture, at, atDemoMoment, call, confirm, signInAsSara } from "./testkit";

beforeEach(async () => {
  await signInAsSara();
  atDemoMoment();
  mockControls.secondDoor = false;
});

describe("dev 'accept any QR' mode (front-end testing only)", () => {
  it("is OFF under Jest by default, so the contract tests keep the real rules", async () => {
    expect(mockControls.acceptAnyQr).toBe(false);
    expect((await confirm("https://example.com")).body.data.code).toBe("MALFORMED");
  });

  it("when on, any QR becomes a real student and is admitted", async () => {
    mockControls.acceptAnyQr = true;
    const r = await confirm("https://example.com/whatever");
    expect(r.body.data.code).toBe("VALID");
    expect(r.body.data.student.reference).toMatch(/^KM-2610-/);
  });

  it("the same QR is always the same student: second scan is 'already', count moves once", async () => {
    mockControls.acceptAnyQr = true;
    const first = (await confirm("hello-world")).body.data;
    const second = (await confirm("hello-world")).body.data;
    expect(second.student.reference).toBe(first.student.reference);
    expect(first.code).toBe("VALID");
    expect(second.code).toBe("ALREADY_CHECKED_IN");
    expect((await call("get", "/checkin/active")).body.data.open[0].arrived).toBe(9);
  });

  it("different QR codes give (mostly) different students", async () => {
    mockControls.acceptAnyQr = true;
    const refs = new Set<string>();
    for (const q of ["a", "b", "c", "d", "e", "f"]) {
      refs.add((await confirm(`qr-${q}`, ETB_DOOR)).body.data.student.reference);
    }
    expect(refs.size).toBeGreaterThan(2);
  });

  it("the real window rule still applies", async () => {
    mockControls.acceptAnyQr = true;
    at("15:30");
    expect((await confirm("anything")).body.data.code).toBe("WINDOW_CLOSED");
  });

  it("a real ticket is left alone", async () => {
    mockControls.acceptAnyQr = true;

    expect((await confirm(fixture("ALREADY_CHECKED_IN"))).body.data.code).toBe(
      "ALREADY_CHECKED_IN",
    );
  });
});
