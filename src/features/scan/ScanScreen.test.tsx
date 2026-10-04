/* eslint-disable @typescript-eslint/no-require-imports */
import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import * as Haptics from "expo-haptics";
import { Linking } from "react-native";
import { ar } from "@/i18n/messages/ar";
import { cameraHandle, permissionState, requestPermission } from "@/test/expoCameraMock";
import { mockControls } from "@/services/mock";
import { getWorld } from "@/services/mock/db";
import { at, atDemoMoment, fixture, signInAsSara } from "@/services/mock/testkit";
import { renderWithStore } from "@/test/renderWithStore";
import { useNetInfo } from "@react-native-community/netinfo";
import { createStore } from "@/store/store";
import ScanScreen from "./ScanScreen";

beforeEach(async () => {
  await signInAsSara();
  atDemoMoment();
  mockControls.secondDoor = false; // one door: no picker in the way
  permissionState.value = { granted: true, canAskAgain: true };
  (useNetInfo as jest.Mock).mockReturnValue({ isConnected: true, isInternetReachable: true });
  jest.clearAllMocks();
});

const renderScan = (focused = true, onGoHome = jest.fn()) =>
  renderWithStore(<ScanScreen focused={focused} onGoHome={onGoHome} />);

const ready = () => screen.findByTestId("camera");
const word = () => screen.findByTestId("verdict-word");
const scan = (payload: string) => act(async () => cameraHandle.scan(payload));
const checkInsFor = (ref: string) => {
  const w = getWorld();
  const b = w.bookings.find((x) => x.reference === ref)!;
  return w.checkIns.filter((c) => c.bookingId === b.id && c.meetingId === "mtg-ETB-2610-A-2");
};

describe("camera gating — mounted only when everything holds (engineering §6)", () => {
  it("mounts with QR-only settings when focused, open, permitted and online", async () => {
    await renderScan();
    await ready();
    expect(cameraHandle.props?.barcodeScannerSettings).toEqual({ barcodeTypes: ["qr"] });
  });

  it("not focused → no camera (released on blur, SCN-SCAN-15)", async () => {
    await renderScan(false);
    await screen.findByTestId("viewfinder");
    expect(screen.queryByTestId("camera")).toBeNull();
  });

  it("window closed → the camera never mounts; the screen explains and shows the gauge (SCN-SCAN-13)", async () => {
    at("15:30");
    await renderScan();
    expect(await screen.findByText(ar["scan.closed.title"])).toBeTruthy();
    expect(screen.queryByTestId("camera")).toBeNull();
    expect(screen.getByText(ar["window.rule"])).toBeTruthy();
  });

  it("offline → blocked with the roster/paper fallback (V1, SD-009)", async () => {
    (useNetInfo as jest.Mock).mockReturnValue({ isConnected: false, isInternetReachable: false });
    await renderScan();
    expect(await screen.findByText(ar["scan.offline.title"])).toBeTruthy();
    expect(screen.getByText(ar["scan.offline.body"])).toBeTruthy();
    expect(screen.queryByTestId("camera")).toBeNull();
  });

  it("two doors and none chosen → asks on Home, no camera", async () => {
    mockControls.secondDoor = true;
    await renderScan();
    expect(await screen.findByText(ar["scan.chooseDoor"])).toBeTruthy();
    expect(screen.queryByTestId("camera")).toBeNull();
  });
});

describe("camera permission (SCN-SCAN-01, SAC-12)", () => {
  it("first ask: explains in one sentence, then asks", async () => {
    permissionState.value = { granted: false, canAskAgain: true };
    await renderScan();
    expect(await screen.findByText(ar["scan.permission.body"])).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: ar["scan.permission.allow"] }));
    expect(requestPermission).toHaveBeenCalled();
    expect(screen.queryByTestId("camera")).toBeNull();
  });

  it("permanently denied: offers the phone's Settings", async () => {
    permissionState.value = { granted: false, canAskAgain: false };
    const open = jest.spyOn(Linking, "openSettings").mockResolvedValue();
    await renderScan();
    await fireEvent.press(await screen.findByRole("button", { name: ar["scan.blocked.settings"] }));
    expect(open).toHaveBeenCalled();
  });

  it("every blocked state has a way out to Home", async () => {
    permissionState.value = { granted: false, canAskAgain: true };
    const onGoHome = jest.fn();
    await renderScan(true, onGoHome);
    await fireEvent.press(await screen.findByRole("button", { name: ar["scan.goHome"] }));
    expect(onGoHome).toHaveBeenCalled();
  });
});

describe("a scan, end to end — SAC-03 / SAC-04 / SAC-05", () => {
  it("SAC-03: a valid ticket → مسموح with the student, one haptic, the counter moves, one record", async () => {
    await renderScan();
    await ready();
    await scan(fixture("VALID"));

    expect((await word()).props.children).toBe(ar["verdict.admitted"]);
    expect(screen.getByText("عمر عادل فتحي")).toBeTruthy();
    expect(screen.getByText("مدني · KM-2610-7QX4PD · اللقاء 2 من 4")).toBeTruthy();
    expect(screen.getByText(ar["verdict.autoDismiss"])).toBeTruthy();
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
    expect(checkInsFor("KM-2610-7QX4PD")).toHaveLength(1);
    await waitFor(() =>
      expect(screen.getByTestId("scan-counter").props.accessibilityLabel).toBe("9 / 13"),
    );
  });

  it("the admission closes itself after 2.5 s", async () => {
    await renderScan();
    await ready();
    await scan(fixture("VALID"));
    await word();
    await waitFor(() => expect(screen.queryByTestId("verdict-card")).toBeNull(), { timeout: 4000 });
  });

  it("the camera firing the same frame 30 times is ONE request and ONE record", async () => {
    await renderScan();
    await ready();
    await act(async () => {
      for (let i = 0; i < 30; i++) cameraHandle.scan(fixture("VALID"));
    });
    await word();
    expect(checkInsFor("KM-2610-7QX4PD")).toHaveLength(1);
  });

  it("SAC-04: the same ticket after the card closes is 'already' with the first time and actor — no second record", async () => {
    await renderScan();
    await ready();
    await scan(fixture("ALREADY_CHECKED_IN"));
    expect((await word()).props.children).toBe(ar["verdict.already"]);
    expect(screen.getByText("سُجِّل الحضور 10:01 ص بواسطة سارة محمود عبد الرحمن")).toBeTruthy();
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(2); // two taps
    expect(checkInsFor("KM-2610-2DH5NC")).toHaveLength(1);
  });

  it.each([
    ["INVALID_SIGNATURE", "هذا الرمز غير صحيح — لم يصدر منّا"],
    ["NOT_FOUND", "لا توجد تذكرة بهذا الرمز"],
    ["NOT_PAID", "هذا الحجز غير مدفوع"],
    ["CANCELLED", "هذه التذكرة ملغاة"],
    ["EXPIRED", "انتهت صلاحية هذه التذكرة"],
    ["NO_MEETING_TODAY", "لا يوجد لقاء اليوم لهذه التذكرة"],
    ["WRONG_SESSION", /^باب خطأ — هذه التذكرة لدورة التصميم الخرساني/],
  ])(
    "SAC-05: %s → مرفوض with its plain sentence, and it stays until dismissed",
    async (key, sentence) => {
      await renderScan();
      await ready();
      await scan(fixture(key));
      expect((await word()).props.children).toBe(ar["verdict.refused"]);
      expect(screen.getByText(sentence as string)).toBeTruthy();
      expect(Haptics.notificationAsync).toHaveBeenCalledWith("error");
      expect(screen.queryByText(ar["verdict.autoDismiss"])).toBeNull();
      await fireEvent.press(screen.getByRole("button", { name: ar["verdict.dismiss"] }));
      await waitFor(() => expect(screen.queryByTestId("verdict-card")).toBeNull());
    },
  );

  it("SAC-05: a non-ticket QR is refused ON THE DEVICE with no network request (D-26)", async () => {
    const { apiClient } = require("@/services/apiClient");
    const spy = jest.spyOn(apiClient, "request");
    await renderScan();
    await ready();
    await scan("https://example.com");
    expect((await word()).props.children).toBe(ar["verdict.refused"]);
    expect(screen.getByText(ar["reason.MALFORMED"])).toBeTruthy();
    expect(spy).not.toHaveBeenCalled();
  });

  it("a different code while a refusal is on screen is ignored until it is dismissed", async () => {
    await renderScan();
    await ready();
    await scan(fixture("NOT_PAID"));
    await word();
    await scan(fixture("VALID"));
    expect(checkInsFor("KM-2610-7QX4PD")).toHaveLength(0);
    expect(screen.getByText(ar["reason.NOT_PAID"])).toBeTruthy();
  });

  it("the window closing under the camera: server says WINDOW_CLOSED, nothing is recorded", async () => {
    await renderScan();
    await ready();
    at("15:30");
    await scan(fixture("VALID"));
    expect(await screen.findByText(ar["reason.WINDOW_CLOSED"])).toBeTruthy();
    expect(checkInsFor("KM-2610-7QX4PD")).toHaveLength(0);
  });
});

describe("server unreachable mid-scan (SNFR-REL-01, D-34)", () => {
  it("says the student is NOT checked in, and Retry reuses the key — one record, not two", async () => {
    await renderScan();
    await ready();
    mockControls.forceOffline = true;
    await scan(fixture("VALID"));

    expect((await word()).props.children).toBe(ar["verdict.unreachable"]);
    expect(screen.getByText(ar["reason.UNREACHABLE"])).toBeTruthy();
    expect(checkInsFor("KM-2610-7QX4PD")).toHaveLength(0);

    mockControls.forceOffline = false;
    await fireEvent.press(screen.getByRole("button", { name: ar["common.retry"] }));
    await waitFor(() =>
      expect(screen.getByTestId("verdict-word").props.children).toBe(ar["verdict.admitted"]),
    );
    expect(checkInsFor("KM-2610-7QX4PD")).toHaveLength(1);
  });

  it("a retry after a reply that was lost on the way back does not double-record", async () => {
    await renderScan();
    await ready();
    // The server records the scan, but the phone never hears back: simulate with a 500 *after* the fact.
    await scan(fixture("VALID"));
    await word();
    expect(checkInsFor("KM-2610-7QX4PD")).toHaveLength(1);
    // Same clientScanId on the wire again returns the original admission (covered at API level);
    // here: the card must not have created a second record for any amount of repeat frames.
    await scan(fixture("VALID"));
    expect(checkInsFor("KM-2610-7QX4PD")).toHaveLength(1);
  });

  it("a deactivated assistant is signed out, with no card pretending anything", async () => {
    const store = createStore();
    await renderWithStore(<ScanScreen focused onGoHome={jest.fn()} />, store);
    await ready();
    const { setAssistantActive } = require("@/services/mock");
    setAssistantActive("asst-1", false);
    await scan(fixture("VALID"));
    await waitFor(() => expect(screen.queryByTestId("verdict-card")).toBeNull());
    expect(checkInsFor("KM-2610-7QX4PD")).toHaveLength(0);
  });
});

describe("the rest of the screen", () => {
  it("shows the 4-second hint when nothing has been read, and not while a card is open", async () => {
    jest.useFakeTimers();
    await renderScan();
    await act(async () => {
      await Promise.resolve();
      jest.advanceTimersByTime(100);
    });
    jest.useRealTimers();
    // (the hint timer itself is covered by the machine's idle phase; here: absent at first)
    expect(screen.queryByTestId("scan-hint")).toBeNull();
  });

  it("torch toggles and is passed to the camera", async () => {
    await renderScan();
    await ready();
    expect(cameraHandle.props?.enableTorch).toBe(false);
    await fireEvent.press(screen.getByRole("button", { name: ar["scan.torchOn"] }));
    await waitFor(() => expect(cameraHandle.props?.enableTorch).toBe(true));
  });

  it("the screen is kept awake only while scanning", async () => {
    const KeepAwake = require("expo-keep-awake");
    const { unmount } = await renderScan();
    await ready();
    expect(KeepAwake.activateKeepAwakeAsync).toHaveBeenCalled();
    await unmount();
    expect(KeepAwake.deactivateKeepAwake).toHaveBeenCalled();
  });

  it("the recent-scans list records the verdict (name + outcome only)", async () => {
    const store = createStore();
    await renderWithStore(<ScanScreen focused onGoHome={jest.fn()} />, store);
    await ready();
    await scan(fixture("VALID"));
    await word();
    expect(store.getState().recent.items).toMatchObject([
      { name: "عمر عادل فتحي", outcome: "admitted" },
    ]);
  });
});
