# Decisions & Assumptions — Scanner app

Append-only log. Every decision an agent makes that isn't already written in the SRS/PRD goes here, with its reason, so the next session doesn't re-litigate it. Format: **SD-xxx · date · decision · why · consequence**.

Numbering continues across phases. Decisions taken during documentation and setup (S0–S4) are SD-001…SD-022; feature phases start at SD-023.

---

## S0–S4 — Documentation and design

### SD-001 · 2026-10-04 · The app's unit of work is a **meeting**, not a session or a course
The brief said "current session". But check-ins are recorded per `(ticketId, meetingId)` (Website DR-16, BR-10), and a session runs several dated meetings (DR-10). Scanning against a session would break the unique constraint and make "already checked in" meaningless across a 4-week course.
**Consequence:** every scan carries an explicit `meetingId`; Home shows the session for context only. SBR-04.

### SD-002 · 2026-10-04 · Sign-in identity is the **phone number**, not email
Dashboard DR-21 makes an assistant's `phoneE164` required and unique (DBR-14) and `email` optional. Email login would fail for an assistant without one, which is the common case for centre staff.
**Consequence:** SCN-AUTH-01. Changing the phone therefore changes the login identity, which is why SCN-PRO-03 requires the current password for that one field.

### SD-003 · 2026-10-04 · First access is an **activation code** issued in the Dashboard, not a password handed over
Alternative considered: the Dashboard sets an initial password and the app forces a change on first login. Rejected — it means a real password travelling over WhatsApp, and a window where a working password exists that nobody set.
**Consequence:** one extra screen (`/(auth)/activate`), the `ActivationCode` entity (SDR-05), and a new Dashboard feature (SD-DEP-03). Closes Dashboard DSH-ASS-05 and Website FR-INT-03.

### SD-004 · 2026-10-04 · The scan window is **server-decided**; the client only renders a countdown
Attendance apps are a well-documented target for device-clock spoofing. A client-side window check is one Settings toggle away from being bypassed.
**Consequence:** SBR-02/03, SCN-GEN-08, a `serverClock` service, and `Date.now()` banned outside it by ESLint. SAC-02 explicitly tests a forward-set clock.

### SD-005 · 2026-10-04 · Window = **60 min before start → 30 min after end**, both configurable
60 minutes matches the Dashboard's existing manual-check-in rule (DBR-13), so the two apps agree. 30 minutes after the end covers the late arrival who still attended.
**Consequence:** SDR-03 adds `scanOpensBeforeMinutes` and `scanClosesAfterMinutes` to SiteSettings. Open question SQ-02 for the client.

### SD-006 · 2026-10-04 · Any active assistant may work any open door (no assignment model in V1)
The Dashboard has no concept of assigning an assistant to a session or meeting, and inventing one would mean building a Dashboard feature before this app can be used.
**Consequence:** SG14 is handled by the door picker (SCN-HOME-07) instead of by assignment. Assumption SA-04; a real assignment model is a later phase if the centre grows.

### SD-007 · 2026-10-04 · The scan path calls **`/checkin/confirm` directly**, not `verify` then `confirm`
Website FR-INT-01/02 define both. Two round trips at a door doubles the latency for no benefit: scanning *is* the intent to admit, and `confirm` returns the same verification result plus the record.
**Consequence:** `verify` is kept in the contract (unchanged) and used by the read-only "check a ticket" path and by tests. SCN-SCAN-06. Halves p95 scan-to-verdict.

### SD-008 · 2026-10-04 · Four reason codes **added** to the frozen set
Website FR-INT-05 freezes the algorithm and the FR-INT-01 codes so tickets issued today stay valid. It does not forbid *adding* codes. `WRONG_SESSION` is the most likely real-world rejection (two courses the same evening); `WINDOW_CLOSED`, `ASSISTANT_INACTIVE` and `DEVICE_REVOKED` have no existing equivalent.
**Consequence:** SRS §7.4 marks them; §7.6 flags them for the backend; existing codes keep their meaning exactly. Logged in the SRS revision history.

### SD-009 · 2026-10-04 · Offline scanning is **blocked in V1**; the queue is its own later phase (S9)
Verifying a signature offline would require shipping the HMAC secret into the APK (SC-05) — not acceptable. So an offline scan can only be *recorded*, never *verified*. Blocking loudly, with the Dashboard's printed roster as the fallback, is the honest V1. The queue is genuinely useful but it is a feature with its own failure modes, and it must never imply a student was admitted.
**Consequence:** SCN-SCAN-14 is Must (block) / Should (queue). SAC-09 covers both. Open question SQ-08.

### SD-010 · 2026-10-04 · The offline queue stores **no student data**
Considered and rejected: pre-downloading the roster (hashed or encrypted) so offline scans could be matched locally. That puts student PII on a personal phone for a 30-minute benefit, and creates a revocation-staleness problem.
**Consequence:** SCN-QUE-01 stores `{ clientScanId, payload, meetingId, scannedAt }` only. SNFR-PRIV-03.

### SD-011 · 2026-10-04 · Assistants see **no email and no money**, ever
Luma's "check-in staff" role is the right model: scan, check in, see today's list, nothing else. The assistant needs a phone number (to call the student standing outside) but has no business seeing what anyone paid.
**Consequence:** SCN-GEN-09, SCN-STU-03, SNFR-PRIV-01. Showing an amount anywhere in this app is a defect, not a feature.

### SD-012 · 2026-10-04 · Changing language **reloads the app**
React Native cannot flip layout direction live; `I18nManager.forceRTL` needs a restart. The alternatives were an Arabic-only V1 (loses platform parity) or a pretend switch that leaves the layout mirrored wrongly.
**Consequence:** SCN-GEN-03 — the setting states it and calls `Updates.reloadAsync()` after confirmation. Copy is externalised from S1 so English is never retrofitted.

### SD-013 · 2026-10-04 · Mock API is an **axios adapter**, not MSW
The Dashboard uses MSW successfully in a browser. Under React Native's Hermes/fetch stack MSW is fragile and version-sensitive, and the app already routes everything through one axios client — so intercepting at the adapter is both simpler and closer to the real transport.
**Consequence:** SMK-01, `src/services/mock/`, dynamic import so it tree-shakes out of release builds.

### SD-014 · 2026-10-04 · Build the **dev clock panel** in S5, before any window-dependent feature
Otherwise every test of the window rule waits for a real evening, and the four window states never get verified properly.
**Consequence:** SMK-03. Dev builds only, behind a long-press on the Home title.

### SD-015 · 2026-10-04 · Tokens move to `expo-secure-store` as **two short keys**
The boilerplate keeps access + refresh + user in one AsyncStorage JSON blob. AsyncStorage is unencrypted, and SecureStore values are unreliable above ~2048 bytes — so a single blob containing the profile would be both the wrong store and the wrong shape.
**Consequence:** B-02/B-04, one `tokenStore` service, SNFR-SEC-02. The profile stays in memory and the RTK Query cache.

### SD-016 · 2026-10-04 · Bearer tokens, not an httpOnly cookie
The Dashboard uses a cookie session because it is a browser SPA where that is strictly better. A native app has no XSS surface of that kind, cannot benefit from `SameSite`, and needs explicit refresh-token rotation and multi-device revocation.
**Consequence:** SRS §7.2. `X-Client: scanner` and `X-Client-Version` on every request so the backend can refuse an old build.

### SD-017 · 2026-10-04 · Undo is allowed for **the assistant's own check-in, within 5 minutes**
A mis-scan at a door is common and the owner isn't there. Unlimited undo would let an assistant quietly remove attendance; no undo means a phone call for every mistake.
**Consequence:** SBR-08, soft delete with `undoneAt`/`undoneBy` (Dashboard DR-16a), audited. `undoWindowMinutes` in SiteSettings (SDR-03). Open question SQ-04.

### SD-018 · 2026-10-04 · The app is paper-white; **only the scan screen is dark**
A camera preview inside a white sheet is unusable; a dark app on a drafting-paper platform is off-brand and makes the roster a worse reading surface.
**Consequence:** DESIGN_SYSTEM §3.2 adds four `scan-*` tokens and nothing else. No new brand colours.

### SD-019 · 2026-10-04 · Fonts are replaced with the platform pair, obtained as **TTF**
The boilerplate ships Rubik + Tajawal (13 files) from the previous product. The platform uses Alexandria + IBM Plex Sans Arabic — but React Native cannot load the Website's woff2 files.
**Consequence:** B-09, SD-DEP-05, six TTF files from Google Fonts with their OFL licences. One brand across three apps.

### SD-020 · 2026-10-04 · Tailwind stays at **3.4** (not v4 like the other two apps)
NativeWind 4.1 requires Tailwind 3.4. The token *values* are shared with the Website and Dashboard; only the plumbing differs.
**Consequence:** `DESIGN_SYSTEM.md` §10.2. Not a mistake to "fix" — an agent that upgrades Tailwind here breaks the build.

### SD-021 · 2026-10-04 · The brand fonts ship as six static TTFs with their internal names rewritten to the filename stem
Three problems had to be solved at once. React Native cannot load woff2, so the Website's and Dashboard's font files are unusable here — and those files are additionally **subset by script** (`alexandria-arabic` + `alexandria-latin`), which RN cannot combine into one family. Alexandria is published upstream only as a **variable** font, and variable TTFs are unreliable with RN on Android. And with the `expo-font` config plugin, **Android resolves a font by its asset filename while iOS resolves it by the PostScript name** — upstream those disagree (`Alexandria SemiBold` vs `Alexandria-SemiBold`), which yields the classic bug where type is right on Android and silently falls back to the system font on iOS.
**Consequence:** the files were taken from the upstream `google/fonts` repository (OFL-1.1, licences included), Alexandria was instanced to static 600 and 700 faces with `fonttools`, and every internal name (family, full name, PostScript, typographic family) was set equal to the filename stem — so one file is one `fontFamily` on both platforms, the same pattern the original boilerplate used for `Rubik-Bold`. They live in `assets/fonts/brand/` with a README. **Closes SD-DEP-05.** If a weight is ever regenerated, rewrite the names the same way or iOS will fall back silently.

### SD-022 · 2026-10-04 · **Correction** — scanning is developed in Expo Go; EAS builds move from S2 to S10
The first draft of these documents stated that `expo-camera` cannot run in Expo Go and made an installed EAS development build a hard gate before S6. **That was wrong.** The Expo SDK 54 camera reference carries an "Included in Expo Go" badge, and barcode scanning works there (there is even an upstream issue titled "Not reading Barcode on DevBuild but works fine on Expo Go"). The error was an unverified assumption, not something any source said.

What a build *is* genuinely needed for, and why S10 is the right home for it:
1. **Config-plugin native config** — the Arabic `cameraPermission` string reaches `NSCameraUsageDescription` only in a built app; in Expo Go, iOS shows Expo's own generic prompt. So SCN-SCAN-01's permission copy can only be *verified* on a build.
2. **Branded icon, splash, `kmscanner://` scheme, edge-to-edge** — all applied at native build time.
3. **Honest performance.** Expo Go's development runtime is not a fair basis for SNFR-PERF-03 (≤ 1 s scan-to-verdict) or SNFR-PERF-05 (30 minutes of continuous scanning without thermal throttling). Measuring those in Expo Go would produce numbers that flatter the app.
4. **Distribution** — the assistants cannot install the app at all without one (S11).

**Consequence:** S2 writes `eas.json` but builds nothing; it needs only a **physical Android phone** with Expo Go (a simulator has no usable camera, which is the real device requirement). S6–S9 develop the whole door flow in Expo Go. S10 produces the first builds and re-runs the permission, performance and native-config checks on them. The Expo account is off the critical path until S10. Corrected in: SRS §2.4 and SD-DEP-04, PRD §10, PHASES §1/§3/§6, MARKET_RESEARCH §4, BOILERPLATE_AUDIT B-12, `agent/engineering.md`, `AGENTS.md`-adjacent `CLAUDE.md`, `README.md`, this log.

---

## S5+ — Implementation

*(append below; keep the newest last)*

### SD-023 · 2026-10-04 · The S1 "brand search returns nothing" check is scoped
Run literally over `.`, the search in `BOILERPLATE_AUDIT` §4 can never come back empty: the docs, `.claude/skills` and `assets/fonts/brand/README.md` name the old brand on purpose (they describe what was removed).
**Consequence:** the check runs over `app/ src/ assets/ *.json *.js *.ts README.md`, excluding `docs/`, `.claude/`, `node_modules/` and `assets/fonts/brand/README.md`. `package.json` and `package-lock.json` were renamed to `scanner-assistant`. S1 passes on that scope.

### SD-024 · 2026-10-04 · Khuta-styled components and modal screens were **deleted**, not restyled
The audit marked `UserCard`, `ProfileNavigationTab(s)`, `ProfileToggleTab`, `SettingItem`, `AllSessionsLogout`, `ModalHeader`, `BackButton`, `ModalBackButton`, `TabLabel`, `OtpInput`, the five `(modals)/(profile)` screens and `ChangingPasswordForm` as "keep, restyle". On reading them they were thin markup with hard-coded hex, `Alert.alert`, `TouchableOpacity`, a `white-card` class and passenger-API hooks — every one is rebuilt against the tokens in S4 (`ListRow`, `Avatar`, `ScreenHeader`, `ConfirmSheet`, `CodeInput`) or S8 (the profile screens, under `(modals)/profile/*`). Patching them first would have been throwaway work.
**Also deleted:** `authService.ts`, `profileApis`, `hooks/Profile/*`, `profileSlice`, `authTP`/`profileTP`/`generalUsage` types, `utils/data/components.tsx`, and `mediaService.ts` (it posted to a passenger-backend `/uploads/image`; the avatar endpoint is `/assistant/me/avatar`, S8).
**Preserved:** the one piece of real logic worth keeping — `OtpInput`'s RTL-aware backspace and paste handling — is in git at `8a5e026:src/UI/form/OtpInput.tsx`. **S3's `CodeInput` must start from it** (it has 6 cells and must become 8).
**Kept:** `deviceInfo.ts` (reworked in S3 into the `device` payload), `env.ts`, the axios client, the base query.

### SD-025 · 2026-10-04 · The folder is now a local git repository
It was not one, and S1 deletes a lot. `git init`, baseline commit `8a5e026` ("boilerplate and docs as delivered") before anything was removed, work on `chore/clear-boilerplate`. No remote, no push (`AGENTS.md` §5.5). `core.autocrlf=false` so the Windows checkout does not warn about every skill file.

### SD-026 · 2026-10-04 · Dependencies changed in S1
- **Added** `expo-camera` ~17.0.10 — QR scanning, the whole point of the app (SC-01). **Added** `expo-secure-store` ~15.0.8 — the two tokens (SC-08, B-02). Both via `npx expo install`, so SDK-54-compatible.
- **Removed** `@react-native-community/datetimepicker` — its only user was the deleted sign-up profile screen, and no date input survives (SRS has none). Its config plugin was removed from `app.json` too.
- No pinned version was changed.
- `app.json`: `supportsTablet` left `true` as delivered; the placeholder icon set (`icon`, `adaptive-foreground`, `splash-icon`, `favicon`) is a generated `cyan-deep` title-block square on white — **a placeholder, not the brand mark**.

### SD-027 · 2026-10-04 · Auth plumbing decided in S1 (and one contract assumption)
- The `auth` slice holds only `status: "unknown" | "signedIn" | "signedOut"`. Tokens are in `tokenStore` (SecureStore, keys `scanner.access` / `scanner.refresh`), the profile will be in the RTK Query cache. The root layout runs the cold-start restore (`useRestoreSession`) so a deep link is covered, and hides the splash only once the status is known. The `(root)` group redirects when `signedOut`; the apiClient's refresh-failure callback dispatches `signedOut`.
- **Assumption (SRS §7.3 says "rotated pair" without a body shape):** `POST /assistant/auth/refresh` answers `{ data: { accessToken, refreshToken } }`, matching the platform's single-item envelope (§7.2). If the backend differs, `attemptTokenRefresh` in `src/services/apiClient.ts` is the one place to change. **Flag for the Website backend team.**
- `X-Client: scanner` and `X-Client-Version` are on every request from the shared client (SRS §7.2). Request logging is `__DEV__`-only, method and path, nothing else (B-03).

### SD-028 · 2026-10-04 · Dependencies added in S2
All via `npx expo install` (SDK-54-compatible); no pinned version changed.
- `jest`, `jest-expo`, `@types/jest` (dev) — the test runner (SNFR-MNT-05). `@testing-library/react-native` **14.0.1** (dev) — component tests; v14 is React-19-only and **async by default** (`await render(...)`, `await fireEvent.press(...)`); it brings its own `test-renderer`, and `jest-expo` already supplies `react-test-renderer`.
- `react-hook-form`, `zod`, `@hookform/resolvers` — forms and schemas for S3 onward (engineering §8). `zod` resolved to v4; `@hookform/resolvers` 5.x supports it.
- `@react-native-community/netinfo` — the offline banner and, later, the queue (SCN-GEN-05).
- `expo-updates` — `reloadAsync()` for the language switch and the first-launch direction reload (SD-012, SD-030). No update channel is configured.
- **Not added:** `expo-localization` (the audit listed it, but nothing needs it — Arabic is the default for every first launch, and a language is only ever chosen in Settings; installed once, then removed with its plugin). `eslint-plugin-react-native-a11y` (accessibility is asserted through RNTL role/name queries and the TalkBack rows in `DEVICE_VERIFICATION.md`; an extra lint plugin against ESLint 9 flat config was not worth the risk). `expo-audio` and `expo-keep-awake` wait for S7.
- Jest needs the ESM-only packages the app imports (`query-string` and helpers, `immer`/Redux) in `transformIgnorePatterns` — recorded in `jest.config.js`.

### SD-029 · 2026-10-04 · The project lint rules (SNFR-MNT-06) and their exemptions
`eslint.config.js` errors on: a raw hex colour in any string/template (tokens only); `Date.now()` and `new Date()` with no arguments (the device clock decides nothing); `console.*` (logging goes through `devLog`, dev builds only, method + path); and — in UI files (`app/`, `src/components/`, `src/features/**/components/`) — physical direction (`ml-/mr-/pl-/pr-/left-/right-/text-left/text-right/border-l/border-r/rounded-l…` classes and `left/right/marginLeft/…` style keys).
Exempt: the two token files (hex), `serverClock.ts` + `services/mock/**` (the clock), `devLog.ts` (the console), tests and `jest.setup.ts`. Verified by a probe file that triggered every rule, then deleted. A hex colour in `app.json` (`#FFFFFF`, splash/adaptive background) is outside ESLint's reach and is the only one.

### SD-030 · 2026-10-04 · First launch reloads once so the native direction takes effect
`I18nManager.forceRTL(true)` only applies after a restart, so on a fresh install of an Arabic app on an English-system phone the first launch would be LTR. `initLocale()` therefore reloads once when `I18nManager.isRTL` disagrees with the chosen language and records the attempt (`scanner.directionReload`), so a platform that cannot honour the direction can never reload-loop. Locale is stored in `AsyncStorage` (`scanner.locale`) — non-sensitive (SRS §6.4). The splash covers the reload. **Unverified on a device — D-65/D-04.**

### SD-031 · 2026-10-04 · The mock is dev-only by construction, not by configuration
`apiClient.ts` installs the mock behind `__DEV__ && process.env.EXPO_PUBLIC_API_MOCKING === "true"`. Both are compile-time constants, so a release bundle drops the branch and the whole `services/mock` module (SMK-06). **Checked in S2:** `expo export` (production) with `EXPO_PUBLIC_API_MOCKING=true` forced contains no `K7P2QX9M`, `scanner-demo` or `mock-access`; a `--dev` export contains them (positive control). Consequence: an EAS `preview` or `production` build can **never** run on the mock, whatever its env says — a dry run on fake data (review point M2) uses Expo Go or the `development` profile.

### SD-032 · 2026-10-04 · Contract details S2 had to decide (flag for the Website backend)
SRS §7.3 names `GET /assistant/me` and the error envelope but not every field. Decided, and implemented in the mock, `src/domain/*` and `src/services/apiError.ts`:
- `GET /assistant/me` → `{ data: Me, serverTime }` where `Me = Assistant & { centre: { phone, whatsapp } }` and `Assistant = { id, fullName: {ar,en}, phone, email|null, avatarUrl|null, appAccess, isActive }`. No password hash, no activation code, no monetary field.
- Error body → `{ error: { code, message, fields?, retryAfterSeconds?, attemptsRemaining? }, serverTime }` — the two optional numbers are **additions**: the sign-in 429 message needs the wait (SCN-AUTH-07) and the activation screen needs the attempts left (SBR-13), and neither can be inferred client-side.
- `POST /assistant/auth/refresh` → `{ data: { accessToken, refreshToken } }` (SD-027). A refresh of a deactivated account answers 403 `ASSISTANT_INACTIVE`.
- `serverTime` is a **top-level field** on every response, success or error (SRS §7.2) — the client reads it from the body, not a header.

### SD-033 · 2026-10-04 · S3–S5 decisions (read before questioning the contract)
- **WRONG_SESSION vs NO_MEETING_TODAY (SRS §7.4 rows 9/10 vs DUMMY_DATA §5 disagree).** Both fixtures are "another session's ticket", and neither session meets *today*. Implemented: another session's ticket is `WRONG_SESSION` if that session has a meeting within **7 days** (naming it), else `NO_MEETING_TODAY`. Rows 6/7: `PENDING_PAYMENT` → `NOT_PAID`; `CANCELLED`/`REFUNDED` booking or cancelled ticket → `CANCELLED`. **Flag for the backend and the client.**
- **Contract details added (flag for the Website backend):** verdicts are HTTP 200 (refusals included); `fields` values are machine tokens (`INVALID`, `EXPIRED`, `LENGTH`, `NOT_YOURS`, `WINDOW_PASSED`, `ALREADY_UNDONE`, `TAKEN`); error bodies may carry `retryAfterSeconds` / `attemptsRemaining`; `PHONE_TAKEN` (409); roster/active/verdict/undo/sync shapes are the strict Zod schemas in `src/services/contract/schemas.ts` (the contract, as code). Only a *recorded* check-in is replayed on a repeated `clientScanId`. `/checkin/sync` judges each scan at its `scannedAt`, clamped to server now.
- **Cairo time is computed** (`src/domain/cairo.ts`, Egypt DST rule), not `Intl`. The mock signs tickets with its own pure-JS HMAC (`mock/crypto.ts`, verified against Node).
- **Arabic copy deviation:** wrong-door sentence uses "لدورة {course}" (the doc's "لـ{course}" joins badly with "التصميم").
- **Components:** `BottomSheet` uses core `Animated` + `Modal` (not Reanimated); Verdict card = solid status colour + white text (best guess for daylight — **needs D-13**); unreachable card's word is "لم يُسجَّل" / "Not recorded" (my wording).
- **Deps added:** `expo-crypto` (device id / scan ids), `expo-asset` (peer of expo-font, was not hoisted).
- **Order change:** the four base components were built before the S3 screens.

### SD-034 · 2026-10-04 · Fixes from the independent S7 review
- **SBR-07:** undoing a check-in no longer drops its idempotency entry — a retry of the original scan returns the original verdict and never creates a second record.
- **SBR-11 vs SRS §7.4 line 466 (they conflict):** a ticket for *another* session (`WRONG_SESSION`, `NO_MEETING_TODAY`) returns only `correct` (course + time to redirect), never the student or their attendance. The stricter rule wins. If the owner wants the name shown on a wrong-door card, that is a decision to reverse here.
- A retry stays bound to the meeting of the original attempt (`useScanner` remembers it per `clientScanId`).
- `/checkin/sync` refuses a `scannedAt` older than 24 h (`fields.scannedAt = EXPIRED`) — the device clock is not trusted further back (SBR-03, SCN-QUE-06).
- Backend note: a real database needs a unique constraint on (ticketId, meetingId) where `undoneAt` is null; the mock is single-threaded and cannot show that race.

### SD-035 · 2026-10-04 · S10 hardening findings
- **The release bundle contained the mock** after the dev panel was added: `app/dev-panel.tsx` guarded its `require` with an early `return`, which Metro does not remove before collecting dependencies. Fixed by wrapping the `require` in `if (__DEV__) { … }` (same for the gallery). `devLog` call sites are now `if (__DEV__) devLog(...)` so the `[api]` strings are not in release either.
- `npm run check:release` (`scripts/release-check.js`) builds a production bundle with the mock flag forced on and fails on any forbidden string (mock credentials, seed data, dev panel, request log, `/admin/`). `src/security.test.ts` asserts the source-level rules (tokens only in SecureStore, no `Alert.alert`, no console outside `devLog`, no `/admin`, no signature code outside the mock, no email/amount in domain types, no registration route, EAS profiles cannot enable the mock).
- Not done (needs a phone/build/account): EAS builds, TalkBack, 130 % font scale, performance, low-end device. `nativewind/babel` is still absent from `babel.config.js` (D-66).

### SD-036 · 2026-10-04 · S9 offline queue supersedes SD-009's "block offline"
- With S9 built, an offline scan of a **shape-valid** ticket is queued (`{clientScanId, payload, meetingId, scannedAt}` in AsyncStorage, nothing else) and shown as a neutral **"في الانتظار / Queued"** card — never admitted, never counted. A non-ticket is still refused on the device. Cap 200 (then an explicit "queue full" card), batches of 25, exponential backoff 2 s → 60 s, entries leave only when the server acknowledged them, >24 h entries are dropped and reported, sign-out with scans waiting warns first.
- The server judges a queued scan at its `scannedAt` (clamped to server now, refused if >24 h old — SD-034), so a student scanned inside the window is admitted even if the sync happens after it closed. **Flag for the owner:** this is a product decision — an assistant can queue a scan for a student the server will later refuse (the report shows who). If that risk is unacceptable, the queue should be removed and V1's offline block restored.
- The sync report holds student names, so it lives in memory only.

### SD-037 · 2026-10-04 · DEV "accept any QR" mode (to remove at S11)
For front-end testing with no real tickets: with the mock on and outside Jest, `mockControls.acceptAnyQr` is true by default (switch in the dev panel → Scanning). The app skips its on-device shape refusal (`features/scan/devAcceptAny.ts`) and the mock maps any QR to a seeded not-yet-arrived student of the door's session by a hash, remembered per QR (same QR = same student; scanning it again = "already"). Window, already, idempotency rules still apply. Both halves are dead code in a release build (`__DEV__`), and `npm run check:release` still passes. **Remove or ignore when the real backend is wired (S11):** with `EXPO_PUBLIC_API_MOCKING=false` neither half runs.

### SD-038 · 2026-10-06 · Dependency audit: two peers declared, non-breaking fixes only
`npm install` reported 81 advisories and a peer conflict. Asked for by the owner; nothing was upgraded across a major or off the SDK 54 line.
- **`test-renderer` `~1.1.0` (new devDependency).** `@testing-library/react-native` 14 has it as a peer; undeclared, npm picked 1.3.0, whose `react-reconciler` 0.34 needs React ^19.3 while the app is pinned to 19.1.0. 1.1.0 ships `react-reconciler` 0.32 (React ^19.1). Revisit when React moves.
- **`react-native-worklets` `0.5.1` (new dependency, via `npx expo install`).** Required peer of `react-native-reanimated` 4; undeclared, npm picked 0.8.3, but SDK 54 / Expo Go carry native 0.5.1 and a JS/native mismatch fails at runtime.
- **`npm audit fix` without `--force`:** lockfile-only moves inside the existing ranges (axios 1.17 → 1.20 is the only one that ships in the app; `expo` 54.0.37 and `expo-constants` 18.0.14 are the patches `expo install --check` asked for). `--force` was **not** run: it would install Expo 57, NativeWind 2 and Tailwind 4.
- **Remaining advisories are build-time tooling** pinned by SDK 54 / RN 0.81 / Tailwind 3.4 (`@expo/cli`, `@expo/config-plugins`, Metro, Jest 29, `tailwindcss` CLI): they run on the developer's machine against our own files and are not in the APK. They clear with the next Expo SDK upgrade, which is the owner's call.
- Verified: `expo install --check` clean, `expo-doctor` 18/18, typecheck, lint, 979 Jest tests. The Jest suite can time out on a first test per file when all 12 cores are busy; `npx jest --maxWorkers=50%` is stable.

### SD-039 · 2026-12-12 · The mock starts at the demo moment, not the real date
The seed is a fixed October 2026 world, and the mock clock defaulted to the real clock. Once those dates passed (December 2026), the dev app showed no meeting open or upcoming, A2's activation code (`2026-10-11`) was expired, and 18 tests that never pinned the clock failed.
**Consequence:** `defaultControls.clockOffsetMs` puts the mock at **Sat 24 Oct 2026, 10:12 Cairo** (two doors open) on launch, and it runs on from there; the dev panel's "Real clock" and presets are unchanged. A2's code now expires at the end of **31 Oct 2026** (after the demo moment). Accept-any-QR no longer checks `JEST_WORKER_ID` (Jest is gone). `DUMMY_DATA.md` §2 and `MOCK_ACCOUNTS.md` updated.

### SD-040 · 2026-12-12 · No unit tests — removed at the owner's request
The owner asked for every unit test to be deleted and said none are needed. Removed: all 49 `*.test.ts(x)` files, `src/test/`, `src/services/mock/testkit.ts`, `jest.config.js`, `jest.env.js`, `jest.setup.ts`, the `test` script, and the dev dependencies `jest`, `jest-expo`, `@testing-library/react-native`, `@types/jest`, `test-renderer` (`npm uninstall`, nothing upgraded). Kept: the Maestro flows (end-to-end, on a phone), `npm run check:release`, the lint rules, and `contract/schemas.ts` as the strict contract proposal for the backend.
**Before deleting,** the bug fixes below were run once against the old suite: the only failures left were tests asserting the old behaviour (the real clock = 4 October, the old flush result shape, accept-any-QR under Jest).
**Consequence:** the headless gate is `typecheck` + `lint` + `check:release`. What the 17 rules of `security.test.ts` checked (tokens only in SecureStore, no `Alert.alert`, no `/admin`, no signature code outside the mock, no email/amount in domain types, EAS profiles cannot enable the mock) is no longer enforced automatically — the lint rules and `check:release` still cover the console, the clock, colours, direction and the release bundle. `AGENTS.md` §4/§5.3, `CLAUDE.md`, `quality.md`, `README.md` and `RUNBOOK.md` updated so no agent restores them.

### SD-041 · 2026-12-12 · Fixes (phase F1)
- **Repeated haptics:** every camera frame of a code already on screen re-fired the verdict haptic and re-rendered the screen. `onRead` now reports `ignored`; ignored frames only slide the 3 s window in a ref.
- **Cached data hidden on a failed poll:** Home and Students switched to the error state when a refresh failed, even with the last good answer cached — Home lost its Start button on a flaky network. The error state is now for "nothing to show" only.
- **Queue auto-retry stalled** after a partial flush (the effect re-ran on every batch and cancelled its own retry). `useQueueSync` depends on *whether* scans wait; `flushQueue` returns `remaining`/`skipped`, and anything left is retried with backoff.
- **Sync report replaced itself** on each flush, losing earlier rejections. It now adds (same scan → latest line). `reportSet` → `reportAdded`.
- **Runtime parsing (SNFR-REL-04):** `src/services/contract/runtime.ts` — lenient Zod checks on `me`, sign-in, active, roster and verdicts (enums and every timestamp; unknown fields dropped, formats not re-validated, so a harmless backend addition never breaks the door). A bad verdict shows "couldn't reach the server" + Retry with the same `clientScanId`; a bad item in a sync batch stays queued.
- **Scan tab before data:** skeleton while loading, error + Retry when the first load fails — no longer "scanning is closed".
- Arabic-Indic digits match phone numbers in the roster search; the Undo button expires on time; `babel.config.js` no longer lists the reanimated plugin (babel-preset-expo adds `react-native-worklets/plugin`; it ran twice — **D-101**); `services/deviceInfo.ts` (unused) deleted; stale comments fixed.
- **Not fixed (low risk, needs a device to judge):** `(modals)` routes sit outside the `(root)` auth gate; a modal open when the session ends stays until it is closed.

### SD-042 · 2026-12-12 · Design continuation against the mock (phase F1)
Built the SRS items S6–S8 left out, against the mock (the owner: design only, no real backend yet):
- **SCN-HOME-04 / SCN-SCAN-13:** "Open the students list" when the window is closed (Home: under the rule; Scan: primary action, Home as a ghost button under it). Also under "no meeting now", since the next meeting's roster is viewable read-only.
- **SCN-HOME-05:** recent scans are tappable when the server named the student; they open that student's sheet in Students, or fill the search with the reference if the student belongs to another door. `RecentScan` carries the booking reference (memory only).
- **SCN-SCAN-11:** the 4-second hint is a pressable bar on the scan chrome (outside the viewfinder, which never takes touches) that opens Students with the search focused.
- **SCN-STU-09:** the roster refetches whenever the Students tab regains focus.
- Mechanism: a one-shot `studentsIntent` in the `session` slice (`search` | `open` + reference), carried out and cleared by the Students screen.
- **Still not built:** the beep (needs `expo-audio` and a sound asset — the owner's call on adding a dependency), and D-84's profile items (avatar upload, phone change, unsaved-changes guard, scan settings, copy reference).

### SD-043 · 2026-12-12 · Avatar contract details (flag for the Website backend)
- **`DELETE /assistant/me/avatar` → `{ data: {} }`** — a **contract addition**: SCN-PRO-04 asks for a Remove action, and SRS §7.3 lists no endpoint for it. Afterwards `GET /assistant/me` has `avatarUrl: null`.
- **`POST /assistant/me/avatar`**: the multipart field is named **`avatar`** (SRS says only "multipart image"); the app sends JPG/PNG/WebP ≤ 2 MB after a square crop at quality 0.8 and checks type and size first (`domain/avatar.ts`). The server stays the authority and strips EXIF.
- Upload progress is shown as a spinner on the photo plus "Uploading the photo…", not a percentage: RTK Query has no progress channel without putting a callback in Redux state. A percentage is a later polish if wanted.
- The mock answers the upload with the picked photo's own local URI, so a dev build shows the chosen photo.
- `SRS.md` is read-only for agents (`.claude/settings.json`), so its revision history was not updated — **the owner should carry this to SRS §7.3/§7.6.**

### SD-044 · 2026-12-12 · Dependencies and permissions added in F2
- **`expo-audio` ~1.1.1** — the scan beep (SCN-SCAN-09). Playback only, so its config plugin runs with `microphonePermission: false, recordAudioAndroid: false` and the app requests **no microphone**.
- **`expo-clipboard` ~8.0.8** — copy the booking reference (SCN-STU-06) and Help's diagnostics (SCN-PRO-08).
- **`expo-image-picker`** (already installed) now has its config plugin, with Arabic photo/camera texts and `microphonePermission: false` (it adds `RECORD_AUDIO` otherwise). Its `cameraPermission` sets iOS's single camera description, so the text covers both uses (ticket QR and profile photo).
- **Sounds:** four tones generated for this app (`assets/sounds/`, README there) — no third-party audio, no licence. Each under 400 ms so it never slows the door.
- All via `npx expo install`; nothing upgraded. `expo install --check` now asks for `expo-asset` 12.0.13 → 12.0.14: the lockfile did not change for it (a newer SDK 54 patch has been published), and the versions are pinned, so it was left for the owner.

### SD-045 · 2026-12-12 · F2 behaviour decided
- **Scan settings** (SCN-PRO-07): sound (on), haptics (on), torch at camera start (off), keep the screen awake while scanning (on). A `settings` slice saved to AsyncStorage (`scanner.settings`, four booleans), **not** cleared on sign-out — they belong to the phone. The language is still the separate `i18n` setting; "also saved to the profile" is not done (no field in the contract).
- **Feedback per outcome:** admitted = light tap + two rising notes; already = double tap + two equal beeps; refused / not recorded = error pattern + two low notes; **queued = warning pattern + one soft note** (it had no feedback before; it must never feel like an admission).
- **Phone change** (SCN-PRO-03): in Personal info; the current-password field appears only once the number differs from the one on file; one `PATCH` carries whatever changed. `PHONE_TAKEN` → "This number belongs to another assistant" on the phone field.
- **Unsaved-changes guard** (SCN-PRO-09): `usePreventRemove` in the profile frame, so the header back, Android back and the iOS swipe all ask "Discard changes?". A save leaves without asking. The photo is saved on its own and never counts as unsaved. "Tab switch" cannot happen: the profile screens cover the tabs.
- **Copy diagnostics** (SCN-PRO-08): app version, platform, model, OS, device id, language, server-clock offset, queue length, last sync — no student data, no token.
- **Modals and sign-in:** the `(modals)` routes are wrapped in `SignedInOnly`, which redirects to sign-in the moment the session ends (closes the SD-041 gap).
