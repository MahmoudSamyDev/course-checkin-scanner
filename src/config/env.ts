import Constants from "expo-constants";
import { Platform } from "react-native";

/**
 * Build-time configuration. Only `EXPO_PUBLIC_*` variables reach the app, and they are
 * readable by anyone holding the APK — never put a secret in one.
 *
 * A missing variable does not throw at import (that is a white screen): `envError` carries
 * the reason and the root layout shows it as a readable startup screen.
 */

interface EnvConfig {
  API_URL: string;
  API_TIMEOUT: number;
  API_MOCKING: boolean;
}

function resolveApiUrl(rawApiUrl: string) {
  try {
    const parsedUrl = new URL(rawApiUrl);
    const isLocalHost = parsedUrl.hostname === "localhost" || parsedUrl.hostname === "127.0.0.1";

    if (!isLocalHost) return parsedUrl.toString();

    // A phone cannot reach the dev machine through "localhost": use the Metro host instead.
    const devServerHost = Constants.expoConfig?.hostUri?.split(":")[0];
    if (devServerHost) {
      parsedUrl.hostname = devServerHost;
    } else if (Platform.OS === "android") {
      parsedUrl.hostname = "10.0.2.2"; // Android emulator → host loopback
    }
    return parsedUrl.toString();
  } catch {
    return rawApiUrl;
  }
}

const rawApiUrl = process.env.EXPO_PUBLIC_API_URL;

export const envError: string | null = rawApiUrl
  ? null
  : "EXPO_PUBLIC_API_URL is not set. Copy .env.example to .env and restart Metro with `npx expo start -c`.";

export const env: EnvConfig = {
  API_URL: rawApiUrl ? resolveApiUrl(rawApiUrl) : "",
  API_TIMEOUT: Number(process.env.EXPO_PUBLIC_API_TIMEOUT) || 10000,
  API_MOCKING: process.env.EXPO_PUBLIC_API_MOCKING === "true",
};
