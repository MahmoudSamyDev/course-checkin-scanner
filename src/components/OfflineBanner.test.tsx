import { useNetInfo } from "@react-native-community/netinfo";
import { render, screen } from "@testing-library/react-native";
import { isOffline } from "@/hooks/useIsOffline";
import { ar } from "@/i18n/messages/ar";
import OfflineBanner from "./OfflineBanner";

const useNetInfoMock = useNetInfo as jest.Mock;
const online = { isConnected: true, isInternetReachable: true };

describe("isOffline", () => {
  it.each([
    [{ isConnected: false, isInternetReachable: false }, true],
    [{ isConnected: false, isInternetReachable: null }, true],
    [{ isConnected: true, isInternetReachable: false }, true], // wifi without internet
    [{ isConnected: true, isInternetReachable: true }, false],
    [{ isConnected: true, isInternetReachable: null }, false], // still probing: not "sure"
    [{ isConnected: null, isInternetReachable: null }, false], // cold start: unknown
  ])("%j → %s", (state, expected) => {
    expect(isOffline(state)).toBe(expected);
  });
});

describe("<OfflineBanner />", () => {
  it("renders nothing while online", async () => {
    useNetInfoMock.mockReturnValue(online);
    await render(<OfflineBanner />);
    expect(screen.queryByText(ar["offline.banner"])).toBeNull();
  });

  it("renders nothing while connectivity is still unknown", async () => {
    useNetInfoMock.mockReturnValue({ isConnected: null, isInternetReachable: null });
    await render(<OfflineBanner />);
    expect(screen.queryByText(ar["offline.banner"])).toBeNull();
  });

  it("names what cannot be done when offline, as a polite alert", async () => {
    useNetInfoMock.mockReturnValue({ isConnected: false, isInternetReachable: false });
    await render(<OfflineBanner />);

    expect(screen.getByText(ar["offline.banner"])).toBeTruthy();
    const alert = screen.getByRole("alert");
    expect(alert.props.accessibilityLiveRegion).toBe("polite");
  });
});
