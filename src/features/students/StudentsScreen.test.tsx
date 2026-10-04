/* eslint-disable @typescript-eslint/no-require-imports */
import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { Linking } from "react-native";
import { ToastProvider } from "@/components/ui/Toast";
import { ar } from "@/i18n/messages/ar";
import { mockControls } from "@/services/mock";
import { getWorld } from "@/services/mock/db";
import { at, atDemoMoment, bookingIdOf, call, scanId, signInAsSara } from "@/services/mock/testkit";
import { renderWithStore } from "@/test/renderWithStore";
import StudentsScreen from "./StudentsScreen";

beforeEach(async () => {
  await signInAsSara();
  atDemoMoment();
  mockControls.secondDoor = false;
});

const renderStudents = () =>
  renderWithStore(
    <ToastProvider>
      <StudentsScreen onGoHome={jest.fn()} />
    </ToastProvider>,
  );

const row = (name: string) => screen.findByRole("button", { name: new RegExp(name) });
const checkIns = (ref: string) => {
  const b = getWorld().bookings.find((x) => x.reference === ref)!;
  return getWorld().checkIns.filter(
    (c) => c.bookingId === b.id && c.meetingId === "mtg-ETB-2610-A-2" && !c.undoneAt,
  );
};

describe("<StudentsScreen /> — the roster (SCN-STU-01…05, 08)", () => {
  it("skeleton rows first, then 'not yet' by default: 5 of 13, with counts on the chips", async () => {
    mockControls.latencyMs = 200;
    await renderStudents();
    expect(screen.getByTestId("students-loading")).toBeTruthy();
    expect(await screen.findByRole("button", { name: "لم يحضروا 5" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "حضروا 8" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "الكل 13" })).toBeTruthy();
    expect(screen.getAllByText("لم يحضر")).toHaveLength(5);
  });

  it("the longest name survives, and the cancelled booking is not on the roster", async () => {
    await renderStudents();
    expect(await row("عبد الرحمن محمد عبد العظيم الشربيني")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "الكل 13" }));
    expect(screen.queryByText(/KM-2610-1CB8RK/)).toBeNull();
  });

  it("the arrived chip lists the 8 who arrived", async () => {
    await renderStudents();
    await fireEvent.press(await screen.findByRole("button", { name: "حضروا 8" }));
    expect(await screen.findAllByText(/^حضر \d\d:\d\d$/)).toHaveLength(8);
  });

  it("search is debounced and finds by name without hamza and by reference tail; no-results offers Clear", async () => {
    await renderStudents();
    await fireEvent.press(await screen.findByRole("button", { name: "الكل 13" }));
    const input = screen.getByLabelText(ar["students.search"]);

    await fireEvent.changeText(input, "احمد");
    expect(await row("أحمد رضا جلال")).toBeTruthy();
    await waitFor(() => expect(screen.queryByText(/عمر عادل/)).toBeNull());

    await fireEvent.changeText(input, "7QX4PD");
    expect(await row("عمر عادل فتحي")).toBeTruthy();

    await fireEvent.changeText(input, "zzzz");
    expect(await screen.findByText("لا نتائج لـ«zzzz»")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: ar["students.noResults.clear"] }));
    expect(await row("عمر عادل فتحي")).toBeTruthy();
  });

  it("an error is a designed state, and Retry recovers", async () => {
    mockControls.forceServerError = true;
    await renderStudents();
    expect(await screen.findByText(ar["home.error.title"])).toBeTruthy();
    mockControls.forceServerError = false;
    await fireEvent.press(screen.getByRole("button", { name: ar["common.retry"] }));
    expect(await screen.findByRole("button", { name: "الكل 13" })).toBeTruthy();
  });

  it("with nothing open it shows the NEXT meeting roster, read-only (SCN-STU-10)", async () => {
    at("18:00");
    await renderStudents();
    expect(await screen.findByText(ar["students.readOnly"])).toBeTruthy();
    await fireEvent.press((await screen.findAllByRole("button", { name: /KM-2610/ }))[0]);
    expect(await screen.findByText(ar["students.sheet.readOnly"])).toBeTruthy();
    expect(screen.queryByRole("button", { name: ar["students.sheet.checkIn"] })).toBeNull();
  });

  it("never shows an email or an amount (SCN-STU-03)", async () => {
    await renderStudents();
    await screen.findByRole("button", { name: "الكل 13" });
    expect(screen.queryByText(/@|EGP|مدفوع/)).toBeNull();
  });
});

describe("the student sheet — SAC-06 manual check-in, SAC-07 undo", () => {
  it("shows attendance for the whole session, and Call / WhatsApp open the right app", async () => {
    const open = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
    await renderStudents();
    await fireEvent.press(await row("يوسف طارق إبراهيم"));
    expect(await screen.findByText("حضر 1 من 4 لقاءات")).toBeTruthy();
    expect(screen.getByText("01500000104")).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: ar["students.sheet.call"] }));
    expect(open).toHaveBeenCalledWith("tel:+201500000104");
    await fireEvent.press(screen.getByRole("button", { name: ar["students.sheet.whatsapp"] }));
    expect(open).toHaveBeenCalledWith("https://wa.me/201500000104");
  });

  it("SAC-06: Check in manually records a MANUAL check-in, closes the sheet and the row updates in place", async () => {
    await renderStudents();
    await fireEvent.press(await row("يوسف طارق إبراهيم"));
    await fireEvent.press(
      await screen.findByRole("button", { name: ar["students.sheet.checkIn"] }),
    );

    expect(await screen.findByText(ar["students.toast.checkedIn"])).toBeTruthy();
    expect(checkIns("KM-2610-8KX1VP")).toMatchObject([{ method: "MANUAL" }]);
    await waitFor(() => expect(screen.getByRole("button", { name: "لم يحضروا 4" })).toBeTruthy());
  });

  it("SAC-07: Undo within 5 minutes returns the student to 'not yet'", async () => {
    await renderStudents();
    await fireEvent.press(await row("خالد نبيل"));
    await fireEvent.press(
      await screen.findByRole("button", { name: ar["students.sheet.checkIn"] }),
    );
    await screen.findByText(ar["students.toast.checkedIn"]);

    await fireEvent.press(await screen.findByRole("button", { name: "حضروا 9" }));
    await fireEvent.press(await row("خالد نبيل"));
    await fireEvent.press(await screen.findByRole("button", { name: ar["students.sheet.undo"] }));

    expect(await screen.findByText(ar["students.toast.undone"])).toBeTruthy();
    expect(checkIns("KM-2610-2PV9GX")).toHaveLength(0);
    await waitFor(() => expect(screen.getByRole("button", { name: "لم يحضروا 5" })).toBeTruthy());
  });

  it("SAC-07: for an old check-in Undo is unavailable, with the reason", async () => {
    await renderStudents();
    await fireEvent.press(await screen.findByRole("button", { name: "حضروا 8" }));
    await fireEvent.press(await row("مريم هاني يوسف"));
    expect(await screen.findByText(ar["students.sheet.undoLocked"])).toBeTruthy();
    expect(screen.queryByRole("button", { name: ar["students.sheet.undo"] })).toBeNull();
  });

  it("an unreachable server says nothing was recorded, and keeps the sheet for another try", async () => {
    await renderStudents();
    await fireEvent.press(await row("يوسف طارق إبراهيم"));
    const btn = await screen.findByRole("button", { name: ar["students.sheet.checkIn"] });
    mockControls.forceOffline = true;
    await fireEvent.press(btn);
    expect(await screen.findByText(ar["students.toast.failed"])).toBeTruthy();
    expect(checkIns("KM-2610-8KX1VP")).toHaveLength(0);
    expect(screen.getByRole("button", { name: ar["students.sheet.checkIn"] })).toBeTruthy();
  });

  it("a student another assistant already admitted is 'already', not a second record", async () => {
    await renderStudents();
    await fireEvent.press(await row("يوسف طارق إبراهيم"));
    const btn = await screen.findByRole("button", { name: ar["students.sheet.checkIn"] });
    await act(async () => {
      await call("post", "/checkin/manual", {
        bookingId: bookingIdOf("KM-2610-8KX1VP"),
        meetingId: "mtg-ETB-2610-A-2",
        clientScanId: scanId(),
      });
    });
    await fireEvent.press(btn);
    expect(await screen.findByText(ar["students.toast.already"])).toBeTruthy();
    expect(checkIns("KM-2610-8KX1VP")).toHaveLength(1);
  });
});
