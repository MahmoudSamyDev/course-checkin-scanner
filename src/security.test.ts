import fs from "fs";
import path from "path";

/**
 * The hard rules of AGENTS.md §6 and SRS §8 as a test over the source tree — the only reviewer
 * when nobody is watching. A failure here is a security or privacy defect, not a style issue.
 */
const ROOT = path.resolve(__dirname, "..");

function walk(dir: string, out: string[] = []): string[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(e.name)) out.push(p);
  }
  return out;
}

const rel = (p: string) => path.relative(ROOT, p).replace(/\\/g, "/");
const all = [...walk(path.join(ROOT, "src")), ...walk(path.join(ROOT, "app"))];
const isTest = (f: string) =>
  /\.test\.tsx?$/.test(f) || f.includes("/test/") || f.includes("testkit");
const prod = all.filter((f) => !isTest(f));
const read = (f: string) => fs.readFileSync(f, "utf8");
const code = (f: string) => read(f).replace(/\/\*[\s\S]*?\*\/|(^|[^:])\/\/.*$/gm, "$1");
const offenders = (files: string[], re: RegExp, allow: RegExp[] = []) =>
  files.filter((f) => re.test(code(f)) && !allow.some((a) => a.test(rel(f)))).map(rel);

describe("secrets and storage", () => {
  it("tokens live in SecureStore only: AsyncStorage is never imported by token code or the API client", () => {
    for (const f of [
      "src/services/tokenStore.ts",
      "src/services/apiClient.ts",
      "src/services/device.ts",
    ]) {
      expect(read(path.join(ROOT, f))).not.toMatch(/async-storage/);
    }
  });

  it("only the locale and nothing else identifying is written to AsyncStorage", () => {
    expect(offenders(prod, /async-storage/, [/^src\/i18n\/index\.ts$/])).toEqual([]);
  });

  it("no app code imports the mock except the one install point", () => {
    const bad = prod.filter((f) =>
      /services\/mock|from "\.\/mock"|require\("\.\/mock"\)/.test(read(f)),
    );
    expect(
      bad
        .map(rel)
        .filter(
          (f) =>
            !/^src\/(services\/(apiClient|mock\/.*)|features\/dev\/.*)\.tsx?$/.test(f) &&
            !/^app\/(dev-panel|gallery)\.tsx$/.test(f),
        ),
    ).toEqual([]);
  });

  it("no HMAC secret, signing or ticket-verification code outside the mock (SC-05)", () => {
    expect(
      offenders(prod, /verifyTicketSignature|hmacSha256|signTicket/, [/^src\/services\/mock\//]),
    ).toEqual([]);
  });

  it("no secret is read from an EXPO_PUBLIC variable (they ship inside the APK)", () => {
    const names = prod.flatMap((f) =>
      [...read(f).matchAll(/EXPO_PUBLIC_[A-Z_]+/g)].map((m) => m[0]),
    );
    for (const n of new Set(names)) expect(n).toMatch(/^EXPO_PUBLIC_API_(URL|TIMEOUT|MOCKING)$/);
  });
});

describe("the API boundary", () => {
  it("never calls /admin/* (Dashboard DBR-01) — only /assistant/* and /checkin/*", () => {
    const paths = prod
      .filter((f) => !f.includes("/services/mock/"))
      .flatMap((f) => [...read(f).matchAll(/url:\s*[`"'](\/[a-z-]+)/g)].map((m) => m[1]));
    expect(paths.length).toBeGreaterThan(5);
    for (const p of new Set(paths)) expect(["/assistant", "/checkin"]).toContain(p);
  });

  it("the device never decides the window or verifies a signature", () => {
    expect(offenders(prod, /Date\.now\(\)/, [/^src\/services\/(serverClock|mock\/)/])).toEqual([]);
  });
});

describe("privacy (SNFR-PRIV-01…03)", () => {
  it("no student email or monetary field exists in any domain type the screens use", () => {
    for (const f of ["src/domain/session.ts", "src/domain/verdict.ts"]) {
      const code = read(path.join(ROOT, f)).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
      expect(code).not.toMatch(/\bemail\b|\bamount\b|\bprice\b|paymentStatus/i);
    }
  });

  it("no student data is persisted: no storage call near roster/student/verdict code", () => {
    const files = prod.filter((f) => /features\/(students|scan|checkin|home)\//.test(rel(f)));
    expect(files.length).toBeGreaterThan(5);
    expect(offenders(files, /AsyncStorage|SecureStore|MMKV|FileSystem/)).toEqual([]);
  });

  it("logging: console is used only by devLog, and never with a body, token, payload or name", () => {
    expect(
      offenders(prod, /console\.(log|warn|error|info|debug)/, [
        /^src\/services\/devLog\.ts$/,
        /^src\/services\/mock\//,
      ]),
    ).toEqual([]);
    const log = read(path.join(ROOT, "src/services/apiClient.ts")).match(/devLog\([^)]*\)/g) ?? [];
    for (const l of log) expect(l).not.toMatch(/data|body|token|payload|header|param/i);
  });
});

describe("product rules in code (AGENTS.md §6)", () => {
  it("no Alert.alert for a product decision — ConfirmSheet only", () => {
    expect(offenders(prod, /Alert\.alert|\bAlert\b.*from "react-native"/)).toEqual([]);
  });

  it("no registration route and no self-service reset exists (SCN-AUTH-09/10)", () => {
    const routes = walk(path.join(ROOT, "app")).map(rel).join(" ");
    expect(routes).not.toMatch(/sign-up|signup|register|forgot|reset-password/i);
  });

  it("the Scan screen never mounts the camera outside ScannerCamera (one preview, one gate)", () => {
    expect(
      offenders(prod, /from "expo-camera"/, [
        /^src\/features\/scan\/(ScannerCamera|ScanScreen)\.tsx$/,
      ]),
    ).toEqual([]);
  });

  it("a queued or unverified scan is never styled as an admission (SCN-QUE-02)", () => {
    const card = read(path.join(ROOT, "src/components/scan/VerdictCard.tsx"));
    expect(card).toMatch(/queued:\s*\{[^}]*bg-neutral/);
    expect(card).not.toMatch(/queued:\s*\{[^}]*bg-success/);
  });
});

describe("app configuration", () => {
  const app = JSON.parse(read(path.join(ROOT, "app.json"))).expo;

  it("asks for the camera and nothing else dangerous", () => {
    const plugins = JSON.stringify(app.plugins);
    expect(plugins).toMatch(/expo-camera/);
    expect(plugins).not.toMatch(/location|contacts|notifications|bluetooth|microphone/i);
    expect(JSON.stringify(app.android ?? {})).not.toMatch(/ACCESS_FINE_LOCATION|RECORD_AUDIO/);
  });

  it("identifiers are this product's, not the starter's", () => {
    expect(app.android.package).toBe("com.karimmostafa.scanner");
    expect(app.ios.bundleIdentifier).toBe("com.karimmostafa.scanner");
    expect(app.scheme).toBe("kmscanner");
  });

  it("the EAS build profiles cannot ship the mock: only `development` mentions it as true", () => {
    const eas = JSON.parse(read(path.join(ROOT, "eas.json")));
    expect(eas.build.preview.env.EXPO_PUBLIC_API_MOCKING).toBe("false");
    expect(eas.build.production.env.EXPO_PUBLIC_API_MOCKING).toBe("false");
  });
});
