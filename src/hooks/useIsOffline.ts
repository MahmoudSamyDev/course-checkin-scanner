import { useNetInfo } from "@react-native-community/netinfo";

interface NetState {
  isConnected: boolean | null;
  isInternetReachable: boolean | null;
}

/**
 * "Offline" means we are *sure*: no connection, or a connection NetInfo has probed and found
 * to reach nothing. `null` (still checking) is not offline — a banner that flashes on every
 * cold start would teach the assistants to ignore it (SCN-GEN-05).
 */
export function isOffline({ isConnected, isInternetReachable }: NetState): boolean {
  return isConnected === false || isInternetReachable === false;
}

export function useIsOffline(): boolean {
  const { isConnected, isInternetReachable } = useNetInfo();
  return isOffline({ isConnected, isInternetReachable });
}
