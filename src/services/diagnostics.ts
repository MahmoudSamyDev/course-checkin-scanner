import Constants from "expo-constants";
import * as Device from "expo-device";
import { Platform } from "react-native";
import { getDeviceId } from "./device";
import { getOffsetMs, hasSynced } from "./serverClock";

/**
 * "Copy diagnostics" (SCN-PRO-08): what the centre needs to help with a phone that misbehaves —
 * device and app facts, the clock offset, the queue — and **no student data**, no token, no QR
 * payload (SNFR-PRIV-02). Plain English on purpose: it is read by whoever fixes the problem.
 */
export async function buildDiagnostics(facts: {
  queueLength: number;
  lastSyncAt: number | null;
  locale: string;
}): Promise<string> {
  const deviceId = await getDeviceId().catch(() => "unknown");
  const offsetS = Math.round(getOffsetMs() / 1000);
  return [
    "Scanner diagnostics",
    `App: ${Constants.expoConfig?.version ?? "?"} (${Platform.OS}${__DEV__ ? ", dev build" : ""})`,
    `Device: ${Device.manufacturer ?? "?"} ${Device.modelName ?? Device.modelId ?? "?"}`,
    `OS: ${Platform.OS} ${String(Device.osVersion ?? Platform.Version ?? "?")}`,
    `Device id: ${deviceId}`,
    `Language: ${facts.locale}`,
    `Server clock: ${hasSynced() ? `${offsetS >= 0 ? "+" : ""}${offsetS} s vs this phone` : "not synced yet"}`,
    `Queued scans: ${facts.queueLength}`,
    `Last sync: ${facts.lastSyncAt ? new Date(facts.lastSyncAt).toISOString() : "never"}`,
  ].join("\n");
}
