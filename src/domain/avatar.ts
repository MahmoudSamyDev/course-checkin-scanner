/**
 * The avatar file rules (SCN-PRO-04): JPG, PNG or WebP, at most 2 MB. Checked on the device so
 * the assistant hears "too big" at once instead of after an upload; the server checks again and
 * is the authority (and strips EXIF).
 */
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;

const BY_EXTENSION: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};
const ALLOWED = new Set(Object.values(BY_EXTENSION));

export type AvatarCheck =
  | { ok: true; type: string; name: string }
  | { ok: false; problem: "BAD_TYPE" | "TOO_BIG" };

/** `fileSize` may be unknown (some Android pickers); then only the server can judge the size. */
export function checkAvatar(file: {
  uri: string;
  mimeType?: string | null;
  fileSize?: number | null;
}): AvatarCheck {
  const ext = file.uri.split("?")[0].split(".").pop()?.toLowerCase() ?? "";
  const type = file.mimeType?.toLowerCase() ?? BY_EXTENSION[ext] ?? null;
  if (!type || !ALLOWED.has(type)) return { ok: false, problem: "BAD_TYPE" };
  if (typeof file.fileSize === "number" && file.fileSize > AVATAR_MAX_BYTES) {
    return { ok: false, problem: "TOO_BIG" };
  }
  const extension = type === "image/jpeg" ? "jpg" : type.slice("image/".length);
  return { ok: true, type, name: `avatar.${extension}` };
}
