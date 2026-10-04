import Constants from "expo-constants";
import * as Device from "expo-device";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import type { DeviceInfo } from "@/domain/auth";
import { newUuid } from "./uuid";

/**
 * This phone's identity for the API (SDR-04, SCN-AUTH-11). The `deviceId` is generated once and
 * kept in SecureStore until uninstall — it survives sign-out on purpose, so the Dashboard sees
 * one device per phone, not one per sign-in.
 */
export const DEVICE_ID_KEY = "scanner.deviceId";

export async function getDeviceId(): Promise<string> {
  const existing = await SecureStore.getItemAsync(DEVICE_ID_KEY);
  if (existing) return existing;

  const id = newUuid();
  await SecureStore.setItemAsync(DEVICE_ID_KEY, id);
  return id;
}

export async function getDeviceInfo(): Promise<DeviceInfo> {
  return {
    deviceId: await getDeviceId(),
    platform: Platform.OS === "ios" ? "ios" : "android",
    model: Device.modelName ?? Device.modelId ?? "unknown",
    osVersion: String(Device.osVersion ?? Platform.Version ?? "unknown"),
    appVersion: Constants.expoConfig?.version ?? "0.0.0",
  };
}
