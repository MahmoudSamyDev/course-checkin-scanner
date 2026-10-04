import * as Crypto from "expo-crypto";

/** RFC 4122 v4. One place to get an id (device id now; `clientScanId` in S7). */
export function newUuid(): string {
  return Crypto.randomUUID();
}
