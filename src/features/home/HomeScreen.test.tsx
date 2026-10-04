import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { ToastProvider } from "@/components/ui/Toast";
import { ar } from "@/i18n/messages/ar";
import { mockControls } from "@/services/mock";
import { at, atDemoMoment, signInAsSara } from "@/services/mock/testkit";
import { renderWithStore } from "@/test/renderWithStore";
import { doorChosen } from "@/store/slices/session";
import { createStore } from "@/store/store";
import { checkinApi } from "../checkin/api";
import HomeScreen from "./HomeScreen";

beforeEach(async () => {
  await signInAsSara();
  atDemoMoment();
});

const renderHome = (onStartScan = jest.fn(), store = createStore()) =>
  renderWithStore(
    <ToastProvider>
      <HomeScreen onStartScan={onStartScan} />
    </ToastProvider>,
    store,
  );

const start = () => screen.findByRole("button", { name: ar["home.start"] });

describe("<HomeScreen />", () => {
  it("shows a skeleton first, never a bare spinner (SCN-GEN-06)", async () => {
    mockControls.latencyMs = 200;
    await renderHome();
    expect(screen.getByTestId("home-loading")).toBeTruthy();
    await screen.findByTestId("title-block").catch(() => undefined);
  });

  it("two doors open and none chosen: asks which door", async () => {
    await renderHome();
    expect(await screen.findByText(ar["home.door.choose"])).toBeTruthy();
    expect(screen.queryByRole("button", { name: ar["home.start"] })).toBeNull();
  });

  it("choosing a door shows its facts, the gauge, the tally and an enabled Start button", async () => {
    const store = createStore();
    store.dispatch(doorChosen("mtg-ETB-2610-A-2"));
    const onStartScan = jest.fn();
    await renderHome(onStartScan, store);

    expect(await screen.findByRole("header", { name: "ETABS للتحليل والتصميم" })).toBeTruthy();
    expect(screen.getByText("ETB-2610-A · اللقاء 2 من 4")).toBeTruthy();
    expect(screen.getByText("السبت 24 أكتوبر")).toBeTruthy();
    expect(screen.getByText("10:00–14:00")).toBeTruthy();
    expect(screen.getByLabelText("8 من 13 حضروا · 5 لم يحضروا")).toBeTruthy();
    expect(screen.getByTestId("window-gauge").props.accessibilityLabel).toMatch(
      /^المسح مفتوح — يغلق بعد/,
    );
    expect(screen.getByText("أنت على: ETABS للتحليل والتصميم · قاعة 2")).toBeTruthy();

    await fireEvent.press(await start());
    expect(onStartScan).toHaveBeenCalledTimes(1);
  });

  it("one door open: no picker, straight to the meeting", async () => {
    mockControls.secondDoor = false;
    await renderHome();
    expect(await start()).toBeTruthy();
    expect(screen.queryByText(ar["home.door.change"])).toBeNull();
  });

  it("Change opens the door sheet, and picking switches the door", async () => {
    const store = createStore();
    store.dispatch(doorChosen("mtg-ETB-2610-A-2"));
    await renderHome(jest.fn(), store);
    await fireEvent.press(await screen.findByRole("button", { name: ar["home.door.change"] }));
    expect(await screen.findByRole("header", { name: ar["home.door.title"] })).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: /SAFE لتصميم البلاطات · قاعة 3/ }));
    expect(store.getState().session.meetingId).toBe("mtg-SAF-2610-X-1");
  });

  it("window not open yet: no Start button, the rule is explained, the next door named (SCN-HOME-06)", async () => {
    at("08:35");
    await renderHome();
    expect(await screen.findByText(ar["window.rule"])).toBeTruthy();
    expect(screen.queryByRole("button", { name: ar["home.start"] })).toBeNull();
    expect(screen.getByText(ar["home.none.title"])).toBeTruthy();
    expect(screen.getByText("يفتح الباب القادم السبت 24 أكتوبر 9:00 ص")).toBeTruthy();
    expect(screen.getByTestId("window-gauge").props.accessibilityLabel).toMatch(
      /^يفتح المسح بعد (25 د|24 د)/,
    );
  });

  it("nothing open for days: the next door is named with its date", async () => {
    at("18:00");
    await renderHome();
    expect(await screen.findByText(ar["home.none.title"])).toBeTruthy();
    expect(screen.getByText(/الثلاثاء 27 أكتوبر 5:00 م/)).toBeTruthy();
  });

  it("a server error is a designed state with Retry, which recovers", async () => {
    mockControls.forceServerError = true;
    await renderHome();
    expect(await screen.findByText(ar["home.error.title"])).toBeTruthy();

    mockControls.forceServerError = false;
    await fireEvent.press(screen.getByRole("button", { name: ar["common.retry"] }));
    expect(await screen.findByText(ar["home.door.choose"])).toBeTruthy();
  });

  it("SCN-HOME-08: when the chosen door's window closes the choice is cleared and a toast says so", async () => {
    const store = createStore();
    store.dispatch(doorChosen("mtg-ETB-2610-A-2"));
    await renderHome(jest.fn(), store);
    await screen.findByTestId("title-block");

    at("15:30"); // ETB closed, SAFE still open

    await store.dispatch(
      checkinApi.endpoints.getActive.initiate(undefined, { forceRefetch: true }),
    );

    await waitFor(() => expect(store.getState().session.meetingId).toBeNull());
    expect(await screen.findByText(ar["home.closedToast"])).toBeTruthy();
  });

  it("never shows an email or an amount", async () => {
    mockControls.secondDoor = false;
    await renderHome();
    await start();
    expect(screen.queryByText(/@|EGP|ج\.م/)).toBeNull();
  });
});
