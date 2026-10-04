// src/config/env.ts

import Constants from "expo-constants";
import { Platform } from "react-native";

interface EnvConfig {
  API_URL: string;
  API_TIMEOUT: number;
}

function resolveApiUrl(rawApiUrl: string) {
  try {
    const parsedUrl = new URL(rawApiUrl);
    const isLocalHost = parsedUrl.hostname === "localhost" || parsedUrl.hostname === "127.0.0.1";

    if (!isLocalHost) {
      return parsedUrl.toString();
    }

    const devServerHost = Constants.expoConfig?.hostUri?.split(":")[0];

    if (devServerHost) {
      parsedUrl.hostname = devServerHost;
    } else if (Platform.OS === "android") {
      parsedUrl.hostname = "10.0.2.2";
    }

    const resolvedUrl = parsedUrl.toString();

    if (resolvedUrl !== rawApiUrl) {
      console.warn(`[env] Rewriting API URL from ${rawApiUrl} to ${resolvedUrl}`);
    }

    return resolvedUrl;
  } catch {
    return rawApiUrl;
  }
}

const validateEnv = () => {
  if (!process.env.EXPO_PUBLIC_API_URL) {
    throw new Error("Missing API_URL");
  }
};

validateEnv();

export const env: EnvConfig = {
  API_URL: resolveApiUrl(process.env.EXPO_PUBLIC_API_URL!),
  API_TIMEOUT: Number(process.env.EXPO_PUBLIC_API_TIMEOUT) || 10000,
};
