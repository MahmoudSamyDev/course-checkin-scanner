import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { useNetInfo } from "@react-native-community/netinfo";
import { ToastProvider } from "@/components/ui/Toast";
import { QUEUE_CAP } from "@/domain/queue";
import type { QueuedScan } from "@/domain/queue";
import { ar } from "@/i18n/messages/ar";
import { apiClient } from "@/services/apiClient";
import { mockControls } from "@/services/mock";
import { getWorld } from "@/services/mock/db";
import { at, atDemoMoment, call, fixture, signInAsSara } from "@/services/mock/testkit";
import { loadQueue, saveQueue, QUEUE_KEY } from "@/services/queueStore";
import { cameraHandle, permissionState } from "@/test/expoCameraMock";
import { newTrackedStore, renderWithStore } from "@/test/renderWithStore";
import { entriesReplaced, scanQueued } from "@/store/slices/queue";
import ProfileScreen from "../profile/ProfileScreen";
import ScanScreen from "../scan/ScanScreen";
import { flushQueue } from "./flush";
import QueueStrip from "./QueueStrip";
import SyncReport from "./SyncReport";

const ETB = "mtg-ETB-2610-A-2";
const entry = (id: string, payload: string, scannedAt?: string): QueuedScan => ({
  clientScanId: id,
  payload,
  meetingId: ETB,
  scannedAt: scannedAt ?? new Date(Date.now() + mockControls.clockOffsetMs - 60_000).toISOString(),
});
const setOnline = (online: boolean) =>
  (useNetInfo as jest.Mock).mockReturnValue({ isConnected: online, isInternetReachable: online });
const checkInsFor = (clientScanId: string) =>
  getWorld().checkIns.filter((c) => c.clientScanId === clientScanId);

beforeEach(async () => {
  await signInAsSara();
  atDemoMoment();
  await call("get", "/assistant/me"); // syncs the server clock, as every real response does
  mockControls.secondDoor = false;
  permissionState.value = { granted: true, canAskAgain: true };
  setOnline(true);
});

describe("scanning while offline (SCN-SCAN-14, SCN-QUE-01/02)", () => {
  async function renderOffline() {
    setOnline(false);
    const store = newTrackedStore();
    await renderWithStore(<ScanScreen focused onGoHome={jest.fn()} />, store);
    await screen.findByTestId("camera");
    return store;
  }
  const scan = (p: string) => act(async () => cameraHandle.scan(p));

  it("a shape-valid scan is QUEUED — the card says 'في الانتظار', never 'مسموح', and no request is sent", async () => {
    const spy = jest.spyOn(apiClient, "request");
    const store = await renderOffline();
    await scan(fixture("VALID"));

    expect((await screen.findByTestId("verdict-word")).props.children).toBe(ar["verdict.queued"]);
    expect(screen.queryByText(ar["verdict.admitted"])).toBeNull();
    expect(screen.getByText(ar["queue.card"])).toBeTruthy();
    expect(spy).not.toHaveBeenCalled();
    expect(store.getState().queue.entries).toHaveLength(1);
    expect(
      getWorld().checkIns.some(
        (c) =>
          c.bookingId &&
          c.at > 0 &&
          c.byAssistantId === "asst-1" &&
          c.clientScanId === store.getState().queue.entries[0].clientScanId,
      ),
    ).toBe(false);
  });

  it("the queued entry holds ONLY the four sync fields — no name, no phone, no verdict (SNFR-PRIV-03)", async () => {
    const store = await renderOffline();
    await scan(fixture("VALID"));
    await screen.findByTestId("verdict-word");
    const [e] = store.getState().queue.entries;
    expect(Object.keys(e).sort()).toEqual(["clientScanId", "meetingId", "payload", "scannedAt"]);
    expect(JSON.stringify(e)).not.toMatch(/عمر|Omar|01000000101/);
  });

  it("a non-ticket is still refused on the device, not queued", async () => {
    const store = await renderOffline();
    await scan("https://example.com");
    expect(await screen.findByText(ar["reason.MALFORMED"])).toBeTruthy();
    expect(store.getState().queue.entries).toHaveLength(0);
  });

  it("the same code held in view is queued once", async () => {
    const store = await renderOffline();
    await act(async () => {
      for (let i = 0; i < 20; i++) cameraHandle.scan(fixture("VALID"));
    });
    expect(store.getState().queue.entries).toHaveLength(1);
  });

  it("a full queue (200) says so instead of pretending the scan was saved", async () => {
    const store = await renderOffline();
    await act(async () => {
      for (let i = 0; i < QUEUE_CAP; i++) store.dispatch(scanQueued(entry(`f${i}`, "x")));
    });
    await scan(fixture("VALID"));
    expect(await screen.findByText(ar["queue.full"])).toBeTruthy();
    expect(store.getState().queue.entries).toHaveLength(QUEUE_CAP);
  });
});

describe("flushQueue (SCN-QUE-03/04/05/06)", () => {
  it("sends the queue; admitted entries leave; the report says who got in (SAC-09)", async () => {
    const store = newTrackedStore();
    store.dispatch(scanQueued(entry("q1", fixture("VALID"))));
    store.dispatch(scanQueued(entry("q2", fixture("ALREADY_CHECKED_IN"))));
    store.dispatch(scanQueued(entry("q3", fixture("NOT_PAID"))));

    const r = await store.dispatch(flushQueue());
    expect(r).toEqual({ ok: true, sent: 3 });
    expect(store.getState().queue.entries).toHaveLength(0);
    expect(store.getState().queue.report.map((l) => l.kind)).toEqual([
      "ADMITTED",
      "ALREADY",
      "REJECTED",
    ]);
    expect(checkInsFor("q1")).toHaveLength(1);
    expect(checkInsFor("q3")).toHaveLength(0);
  });

  it("an unreachable server keeps EVERY entry (removed only when acknowledged) and reports failure", async () => {
    const store = newTrackedStore();
    store.dispatch(scanQueued(entry("q1", fixture("VALID"))));
    mockControls.forceOffline = true;
    expect(await store.dispatch(flushQueue())).toMatchObject({ ok: false });
    expect(store.getState().queue.entries).toHaveLength(1);
    expect(store.getState().queue.syncing).toBe(false);
  });

  it("batches of 25: 60 entries are 3 requests, in order", async () => {
    const store = newTrackedStore();
    for (let i = 0; i < 60; i++) store.dispatch(scanQueued(entry(`b${i}`, "https://example.com")));
    const sizes: number[] = [];
    const real = apiClient.defaults.adapter as (c: {
      url?: string;
      data?: string;
    }) => Promise<unknown>;
    apiClient.defaults.adapter = ((c: { url?: string; data?: string }) => {
      if (c.url === "/checkin/sync") sizes.push(JSON.parse(c.data ?? "{}").scans.length);
      return real(c);
    }) as never;
    await store.dispatch(flushQueue());
    apiClient.defaults.adapter = real as never;
    expect(sizes).toEqual([25, 25, 10]);
    expect(store.getState().queue.entries).toHaveLength(0);
  });

  it("progress is kept when the connection drops mid-flush: acknowledged batches are gone, the rest stay", async () => {
    const store = newTrackedStore();
    for (let i = 0; i < 30; i++) store.dispatch(scanQueued(entry(`p${i}`, "https://example.com")));
    let calls = 0;
    const real = apiClient.defaults.adapter as (c: { url?: string }) => Promise<unknown>;
    apiClient.defaults.adapter = ((c: { url?: string }) => {
      if (c.url === "/checkin/sync" && (calls += 1) === 2) mockControls.forceOffline = true;
      return real(c);
    }) as never;
    const r = await store.dispatch(flushQueue());
    apiClient.defaults.adapter = real as never;
    expect(r.ok).toBe(false);
    expect(store.getState().queue.entries.map((e) => e.clientScanId)).toEqual(
      Array.from({ length: 5 }, (_, i) => `p${25 + i}`),
    );
  });

  it("an entry older than 24 h is dropped, reported as expired, and never sent (SCN-QUE-06)", async () => {
    const store = newTrackedStore();
    const old = new Date(Date.now() + mockControls.clockOffsetMs - 30 * 3600_000).toISOString();
    store.dispatch(scanQueued(entry("old", fixture("VALID"), old)));
    const spy = jest.spyOn(apiClient, "request");
    await store.dispatch(flushQueue());
    expect(spy.mock.calls.some(([c]) => (c as { url?: string }).url === "/checkin/sync")).toBe(
      false,
    );
    expect(store.getState().queue.report[0].kind).toBe("EXPIRED");
    expect(store.getState().queue.entries).toHaveLength(0);
    expect(checkInsFor("old")).toHaveLength(0);
  });

  it("SBR-07: a flush whose answer was lost, repeated, records the student once", async () => {
    const store = newTrackedStore();
    const e = entry("lost-ack", fixture("VALID"));
    store.dispatch(scanQueued(e));
    mockControls.forceOffline = false;
    await store.dispatch(flushQueue());
    store.dispatch(entriesReplaced([e])); // the phone never saw the acknowledgement
    await store.dispatch(flushQueue());
    expect(checkInsFor("lost-ack")).toHaveLength(1);
  });

  it("two flushes at once do not double-send", async () => {
    const store = newTrackedStore();
    store.dispatch(scanQueued(entry("c1", fixture("VALID"))));
    await Promise.all([store.dispatch(flushQueue()), store.dispatch(flushQueue())]);
    expect(checkInsFor("c1")).toHaveLength(1);
  });

  it("a scan judged at its door time still counts after the window has since closed", async () => {
    const store = newTrackedStore();
    store.dispatch(scanQueued(entry("in-window", fixture("VALID"))));
    at("16:00"); // ETB window closed 14:30 — but the scan was taken at 10:11
    store.dispatch(
      entriesReplaced([
        {
          ...entry("in-window", fixture("VALID")),
          scannedAt: new Date(Date.parse("2026-10-24T07:11:00Z")).toISOString(),
        },
      ]),
    );
    await store.dispatch(flushQueue());
    expect(store.getState().queue.report[0].kind).toBe("ADMITTED");
  });
});

describe("persistence — only the four fields touch the disk", () => {
  it("round-trips, drops corrupt rows, and re-picks the four fields", async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const AsyncStorage = require("@react-native-async-storage/async-storage");
    await AsyncStorage.setItem(
      QUEUE_KEY,
      JSON.stringify([
        { ...entry("ok", "TKT1.a.b"), name: "SECRET NAME", phone: "01000000101" },
        { clientScanId: 5 },
        "junk",
      ]),
    );
    const loaded = await loadQueue();
    expect(loaded).toHaveLength(1);
    expect(Object.keys(loaded[0]).sort()).toEqual([
      "clientScanId",
      "meetingId",
      "payload",
      "scannedAt",
    ]);
  });

  it("saving an empty queue removes the key", async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const AsyncStorage = require("@react-native-async-storage/async-storage");
    await saveQueue([entry("a", "x")]);
    expect(await AsyncStorage.getItem(QUEUE_KEY)).not.toBeNull();
    await saveQueue([]);
    expect(await AsyncStorage.getItem(QUEUE_KEY)).toBeNull();
  });

  it("a corrupt file is an empty queue, not a crash", async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    await require("@react-native-async-storage/async-storage").setItem(QUEUE_KEY, "{not json");
    expect(await loadQueue()).toEqual([]);
  });
});

describe("the strip, the report, and the sign-out guard", () => {
  it("Home strip: counts waiting scans (Arabic plural), Send now flushes, then offers the report (SCN-HOME-09)", async () => {
    const store = newTrackedStore();
    store.dispatch(scanQueued(entry("h1", fixture("VALID"))));
    store.dispatch(scanQueued(entry("h2", "https://example.com")));
    await renderWithStore(<QueueStrip onOpenReport={jest.fn()} />, store);
    expect(screen.getByText("مسحان في الانتظار")).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: ar["queue.sendNow"] }));
    await waitFor(() => expect(store.getState().queue.entries).toHaveLength(0));
    expect(await screen.findByRole("button", { name: ar["queue.report.link"] })).toBeTruthy();
  });

  it("nothing waiting and no report: the strip is absent", async () => {
    await renderWithStore(<QueueStrip onOpenReport={jest.fn()} />);
    expect(screen.queryByTestId("queue-strip")).toBeNull();
  });

  it("the report summarises and lists every refusal with the student and the reason", async () => {
    const store = newTrackedStore();
    store.dispatch(scanQueued(entry("r1", fixture("VALID"))));
    store.dispatch(scanQueued(entry("r2", fixture("NOT_PAID"))));
    store.dispatch(scanQueued(entry("r3", fixture("CANCELLED"))));
    await store.dispatch(flushQueue());
    await renderWithStore(<SyncReport onBack={jest.fn()} />, store);
    expect(screen.getByTestId("report-summary").props.children).toBe(
      "1 مسموح · 0 تم مسبقًا · 2 مرفوض",
    );
    expect(screen.getByText("هذا الحجز غير مدفوع")).toBeTruthy();
    expect(screen.getByText("هذه التذكرة ملغاة")).toBeTruthy();
  });

  it("signing out with scans waiting WARNS first; cancel keeps them; confirming deletes them", async () => {
    const store = newTrackedStore();
    store.dispatch(scanQueued(entry("s1", fixture("VALID"))));
    await renderWithStore(
      <ToastProvider>
        <ProfileScreen onOpen={jest.fn()} />
      </ToastProvider>,
      store,
    );
    await screen.findByText("سارة محمود عبد الرحمن");
    await fireEvent.press(screen.getByRole("button", { name: ar["profile.signOut"] }));
    expect(await screen.findByText(ar["queue.signOut.title"])).toBeTruthy();
    expect(store.getState().auth.status).not.toBe("signedOut");

    await fireEvent.press(screen.getByRole("button", { name: ar["common.cancel"] }));
    expect(store.getState().queue.entries).toHaveLength(1);

    await fireEvent.press(screen.getByRole("button", { name: ar["profile.signOut"] }));
    await fireEvent.press(await screen.findByRole("button", { name: ar["queue.signOut.confirm"] }));
    await waitFor(() => expect(store.getState().queue.entries).toHaveLength(0));
  });
});
