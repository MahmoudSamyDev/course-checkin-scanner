import { waitFor } from "@testing-library/react-native";
import { apiClient } from "@/services/apiClient";
import { mockControls } from "@/services/mock";
import {
  ETB_DOOR,
  at,
  atDemoMoment,
  bookingIdOf,
  fixture,
  scanId,
  signInAsSara,
} from "@/services/mock/testkit";
import { newTrackedStore } from "@/test/renderWithStore";
import { checkinApi } from "./api";

const DEVICE_ID = "test-device-1";

beforeEach(async () => {
  await signInAsSara();
  atDemoMoment();
});

const confirmArgs = (payload: string, clientScanId = scanId()) => ({
  payload,
  meetingId: ETB_DOOR,
  clientScanId,
  deviceId: DEVICE_ID,
});

describe("checkin RTK Query endpoints (the contract in code)", () => {
  it("getActive unwraps { data } and returns the open doors and the next meeting", async () => {
    const store = newTrackedStore();
    const r = await store.dispatch(checkinApi.endpoints.getActive.initiate());
    expect(r.data?.open.map((m) => m.id)).toEqual([ETB_DOOR, "mtg-SAF-2610-X-1"]);
    expect(r.data?.next?.id).toBe("mtg-RCD-2610-A-3");
  });

  it("getRoster returns the students for a meeting", async () => {
    const store = newTrackedStore();
    const r = await store.dispatch(checkinApi.endpoints.getRoster.initiate(ETB_DOOR));
    expect(r.data?.students).toHaveLength(13);
    expect(r.data?.readOnly).toBe(false);
  });

  it("a forbidden roster surfaces as a typed error, not a crash", async () => {
    const store = newTrackedStore();
    const r = await store.dispatch(checkinApi.endpoints.getRoster.initiate("mtg-ETB-2610-A-3"));
    expect(r.error).toMatchObject({ status: 403 });
  });

  it("a recorded scan refreshes the tally and the roster by tag — no manual refetch", async () => {
    const store = newTrackedStore();
    const active = store.dispatch(checkinApi.endpoints.getActive.initiate());
    const roster = store.dispatch(checkinApi.endpoints.getRoster.initiate(ETB_DOOR));
    await active;
    await roster;
    expect(checkinApi.endpoints.getActive.select()(store.getState()).data?.open[0].arrived).toBe(8);

    const verdict = await store
      .dispatch(checkinApi.endpoints.confirmCheckIn.initiate(confirmArgs(fixture("VALID"))))
      .unwrap();
    expect(verdict.code).toBe("VALID");

    await waitFor(() =>
      expect(checkinApi.endpoints.getActive.select()(store.getState()).data?.open[0].arrived).toBe(
        9,
      ),
    );
    await waitFor(() => {
      const students = checkinApi.endpoints.getRoster.select(ETB_DOOR)(store.getState()).data
        ?.students;
      expect(students?.find((s) => s.reference === "KM-2610-7QX4PD")?.checkIn).not.toBeNull();
    });
    active.unsubscribe();
    roster.unsubscribe();
  });

  it("a refusal does NOT invalidate anything — nothing changed", async () => {
    const store = newTrackedStore();
    const active = store.dispatch(checkinApi.endpoints.getActive.initiate());
    await active;
    const before = checkinApi.endpoints.getActive.select()(store.getState()).fulfilledTimeStamp;

    await store
      .dispatch(checkinApi.endpoints.confirmCheckIn.initiate(confirmArgs(fixture("NOT_PAID"))))
      .unwrap();
    await new Promise((r) => setTimeout(r, 50));
    expect(checkinApi.endpoints.getActive.select()(store.getState()).fulfilledTimeStamp).toBe(
      before,
    );
    active.unsubscribe();
  });

  it("the same clientScanId on a retry gives the original admission, not 'already' (SBR-07)", async () => {
    const store = newTrackedStore();
    const args = confirmArgs(fixture("VALID"), "one-action");
    const first = await store.dispatch(checkinApi.endpoints.confirmCheckIn.initiate(args)).unwrap();
    const retry = await store.dispatch(checkinApi.endpoints.confirmCheckIn.initiate(args)).unwrap();
    expect(first.code).toBe("VALID");
    expect(retry).toEqual(first);
  });

  it("manual check-in and undo go through the same tags", async () => {
    const store = newTrackedStore();
    const manual = await store
      .dispatch(
        checkinApi.endpoints.manualCheckIn.initiate({
          bookingId: bookingIdOf("KM-2610-2PV9GX"),
          meetingId: ETB_DOOR,
          clientScanId: scanId(),
        }),
      )
      .unwrap();
    expect(manual.code).toBe("VALID");

    const undone = await store
      .dispatch(checkinApi.endpoints.undoCheckIn.initiate({ checkInId: manual.checkIn!.id }))
      .unwrap();
    expect(undone).toMatchObject({ arrived: 8, expected: 13 });
  });

  it("an unreachable server is a network error on the mutation (the card then says 'not checked in')", async () => {
    const store = newTrackedStore();
    mockControls.forceOffline = true;
    const r = await store.dispatch(
      checkinApi.endpoints.confirmCheckIn.initiate(confirmArgs(fixture("VALID"))),
    );
    expect("error" in r && (r.error as { isNetworkError: boolean }).isNetworkError).toBe(true);
  });

  it("the check-in path carries a 4-second timeout (a door cannot wait)", async () => {
    let seen: number | undefined;
    const real = apiClient.defaults.adapter as (c: { timeout?: number }) => Promise<unknown>;
    apiClient.defaults.adapter = ((c: { url?: string; timeout?: number }) => {
      if (c.url === "/checkin/confirm") seen = c.timeout;
      return real(c);
    }) as never;

    const store = newTrackedStore();
    await store.dispatch(
      checkinApi.endpoints.confirmCheckIn.initiate(confirmArgs(fixture("VALID"))),
    );
    apiClient.defaults.adapter = real as never;
    expect(seen).toBe(4000);
  });
});

describe("the window rule is the server's, even through RTK Query", () => {
  it("a scan outside the window comes back WINDOW_CLOSED however the client asks", async () => {
    at("15:30");
    const store = newTrackedStore();
    const v = await store
      .dispatch(checkinApi.endpoints.confirmCheckIn.initiate(confirmArgs(fixture("VALID"))))
      .unwrap();
    expect(v.code).toBe("WINDOW_CLOSED");
  });
});
