import Constants from "expo-constants";
import * as Device from "expo-device";
import { Platform } from "react-native";

type DeviceInfoHeader = {
  deviceType: "mobile";
  os: string;
  osVersion: string;
  appVersion: string;
  brand: string;
  model: string;
};

export function getDeviceInfoHeader() {
  const deviceInfo: DeviceInfoHeader = {
    deviceType: "mobile",
    os: Platform.OS === "android" ? "Android" : "iOS",
    osVersion: String(Device.osVersion ?? Platform.Version ?? "unknown"),
    appVersion: Constants.expoConfig?.version ?? "1.0.0",
    brand: Device.brand ?? Device.manufacturer ?? "unknown",
    model: Device.modelName ?? Device.modelId ?? "unknown",
  };

  return JSON.stringify(deviceInfo);
}
