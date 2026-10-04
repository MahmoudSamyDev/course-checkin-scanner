#!/usr/bin/env node
/**
 * Release-bundle audit (SMK-06, SNFR-SEC-08, D-55). Exports a *production* Android bundle —
 * with the mock flag forced on, the worst case — and fails if anything that must never ship is
 * inside it. Run: `npm run check:release`.
 */
const { execSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const out = fs.mkdtempSync(path.join(os.tmpdir(), "scanner-release-"));
execSync(`npx expo export --platform android --output-dir "${out}"`, {
  stdio: "inherit",
  env: { ...process.env, EXPO_PUBLIC_API_MOCKING: "true" },
});

const dir = path.join(out, "_expo", "static", "js", "android");
const file = fs.readdirSync(dir).find((f) => f.endsWith(".hbc") || f.endsWith(".js"));
const bundle = fs.readFileSync(path.join(dir, file)).toString("latin1");

// Strings that exist only in mock/dev code, or must never be in a build.
const FORBIDDEN = [
  ["mock password", "scanner-demo"],
  ["mock activation code", "K7P2QX9M"],
  ["mock access token", "mock-access-"],
  ["mock ticket secret", "scanner-mock-dev-secret"],
  ["mock seed student", "KM-2610-7QX4PD"],
  ["dev gallery", "look at this one outdoors"],
  ["dev panel", "Reset the mock"],
  ["request log", "[api] "],
  ["admin API", "/admin/"],
];

let failed = 0;
for (const [label, needle] of FORBIDDEN) {
  const hit = bundle.includes(needle);
  if (hit) failed += 1;
  console.log(`${hit ? "FAIL" : "ok  "}  ${label}`);
}
const size = (fs.statSync(path.join(dir, file)).size / 1048576).toFixed(2);
console.log(`bundle: ${file} (${size} MB)`);
fs.rmSync(out, { recursive: true, force: true });
process.exit(failed ? 1 : 0);
