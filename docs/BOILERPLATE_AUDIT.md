# Boilerplate Audit — "Khuta" starter → Assistant Scanner app

| Item | Value |
|---|---|
| Phase | S0 — Setup |
| Date | 2026-10-04 |
| Subject | `Assistant mobile application/` as delivered (the user's own compatibility-tested Expo starter, extracted from the "Khuta Passenger App") |
| Purpose | Decide **keep / restyle / delete / add** for every part, before any feature work. Nothing in §4 is optional: the app must not ship a single Khuta string, colour or font. |

---

## 1. What the boilerplate is

A working Expo Router app with a **complete email/password + OTP auth cycle** and a **profile module**, Arabic-first (RTL forced), NativeWind for styling, Redux Toolkit + RTK Query over an axios client with refresh-and-retry.

| Layer | As delivered | Verdict |
|---|---|---|
| Runtime | Expo SDK **54.0.35**, React Native **0.81.5**, React **19.1.0**, New Architecture **on**, `reactCompiler: true`, `typedRoutes: true` | **Keep.** This is the compatibility set the user pinned; do not bump versions |
| Routing | `expo-router` 6 — `app/(auth)`, `app/(root)/(tabs)`, `app/(modals)`, guard in `(root)/_layout.tsx`, cold-start restore in `app/index.tsx` | **Keep the shape**, replace the contents |
| Styling | `nativewind` 4.1.23 + `tailwindcss` **3.4.17** (NativeWind 4 requires Tailwind 3 — *not* v4 like the Website/Dashboard), `app/global.css`, `tailwind.config.js` | **Keep the mechanism, clear the theme** (§4) |
| State | `@reduxjs/toolkit` 2.11, `react-redux` 9.2; `store.ts` wires **only** `profileApis` + `profileSlice` | **Keep, fix:** `authSlice.ts` exists but is **never registered in the store** — a latent bug |
| Network | `axios` 1.16, `axiosClient.ts` (request/response interceptors, single-flight refresh via `_refreshPromise`, `setOnUnauthorized` hook), `baseQueryWithAxios.ts` for RTK Query | **Keep — this is the best part of the starter.** Two fixes in §3 |
| Config | `src/configs/env.ts` — validates `EXPO_PUBLIC_API_URL`, rewrites `localhost` → LAN host / `10.0.2.2` for emulators | **Keep as is.** Genuinely useful; extend with `EXPO_PUBLIC_API_MOCKING` |
| Storage | `@react-native-async-storage/async-storage` 2.2 holds **access + refresh tokens** under `@khuta/auth` | **Change:** tokens move to `expo-secure-store` (SRS §8.2, SNFR-SEC-02) |
| Fonts | Rubik (6 weights) + Tajawal (7 weights), 13 files, loaded twice (`app.json` `expo-font` plugin **and** `useFonts` in `app/_layout.tsx`) | **Delete both families.** Replace with the brand pair (§4.3) and load once |
| i18n | None. Arabic strings are hard-coded in components; `I18nManager.forceRTL(true)` at module scope | **Add** a message layer (SRS §4.1, SD-012) |
| Tests | None. No Jest config, no e2e, `eslint-config-expo` only | **Add** (phase S2) |

---

## 2. Screen inventory — what survives

The Scanner app has **no self-service account lifecycle**: accounts are issued from the Dashboard (DSH-ASS-02) and activated with a one-time code (SRS §4.2). Most of the starter's auth surface therefore has no product behind it.

| Path | Decision | Why |
|---|---|---|
| `app/index.tsx` | **Rewrite** | Keep the cold-start session check; delete the Khuta logo block, the name "خُطًى", the tagline and the Sudan inter-city copy |
| `app/(auth)/sign-in.tsx` | **Rewrite** | Identity becomes **phone + password**, not email (an assistant's phone is the unique required field — Dashboard DR-21, DBR-14) |
| `app/(auth)/sign-up.tsx` | **Delete** | No registration cycle (SCN-AUTH-09) |
| `app/(auth)/(OTP)/SignUpOtp.tsx`, `LoginVerifyOtp.tsx` | **Delete** | No SMS/email OTP provider in the system; no sign-up |
| `app/(auth)/(OTP)/ForgetPasswordOtp.tsx`, `ForgetPasswordForm.tsx`, `ResetPasswordForm.tsx`, `ResetPasswordDone.tsx`, `ResettingPasswordDone.tsx` | **Delete** | V1 has no self-service reset; a lost password is reset from the Dashboard (SCN-AUTH-10), matching the Dashboard's own DSH-AUTH-07 |
| `app/(auth)/AccountCreationDone.tsx`, `accountSure.tsx`, `SetupProfile.tsx` | **Delete** | Belong to the sign-up funnel |
| `app/(auth)/ChangingPasswordForm.tsx` | **Keep, restyle** | Becomes "change password" inside Profile (SCN-PRO-05) |
| `app/(root)/_layout.tsx` | **Keep, harden** | Good guard pattern; the "network error → treat as authenticated" branch stays (correct for a door app) but must also surface the offline banner |
| `app/(root)/(tabs)/_layout.tsx` | **Rewrite** | 2 tabs → **4** (Home · Scan · Students · Profile); the Scan tab needs a disabled/badged state |
| `app/(root)/(tabs)/index.tsx` | **Rewrite** | Khuta placeholder dashboard → active-session summary |
| `app/(root)/(tabs)/profile.tsx` | **Rewrite** | Keep the UserCard + navigation-list pattern; drop gender / state / national ID / delete-account |
| `app/(modals)/(profile)/PersonalInfo.tsx` | **Rewrite** | Name is read-only; phone requires password re-auth; email + avatar free (SCN-PRO-03/04) |
| `app/(modals)/(profile)/ChangeEmail.tsx` | **Simplify** | No OTP — a plain field inside Personal info |
| `app/(modals)/(profile)/SecurityAndPrivacy.tsx` | **Keep, trim** | Change password + sign out of all devices (SCN-PRO-06) |
| `app/(modals)/(profile)/AppSettings.tsx` | **Keep, repurpose** | Language, scan sound, haptics, torch default (SCN-PRO-07) |
| `app/(modals)/(profile)/HelpAndSupport.tsx` | **Keep, rewrite copy** | "Call the center" + app version + diagnostics |
| `app/(modals)/(profile)/DeleteAccountPerminantly.tsx` | **Delete** | An assistant cannot delete a center-issued account |
| `app/(modals)/notificationModal.tsx` + `src/UI/windows/Home/Notifications/*` | **Delete** | No notification feature in V1 (SRS §10.2) |
| `app/no-network.tsx` | **Keep, rewrite** | Central to this app, not an edge case (SCN-GEN-05) |
| `src/UI/windows/Profile/AllSessionsLogout.tsx`, `ProfileNavigationTab.tsx`, `ProfileNavigations.tsx`, `ProfileToggleTab.tsx`, `SettingItem.tsx`, `UserCard.tsx` | **Keep, restyle** | Sound profile scaffolding; only tokens and copy change |
| `src/UI/windows/Profile/RateAppModal.tsx` | **Delete** | Not a store app for the public |
| `src/UI/form/OtpInput.tsx` | **Keep, repurpose** | Becomes the **activation-code** input (SCN-AUTH-02) — the one OTP asset that earns its place |
| `src/UI/form/DocumentCaptureInput.tsx`, `UploadFile.tsx` | **Delete / fold** | Only an avatar is uploaded; `mediaService.ts` + `expo-image-picker` cover it |
| `src/UI/form/TextFormInput.tsx` | **Rewrite** | Hard-coded hex, `text-left` (breaks RTL), no error slot, no `KeyboardAvoidingView` contract. Becomes `Field` + `Input` (DESIGN_SYSTEM §6) |
| `src/UI/main/PrimaryButton.tsx` | **Rewrite** | Hard-coded `#118EF7` glow shadow and white-on-blue; our primary is **safety yellow with ink text**, no glow. Becomes `Button` with variants + loading |
| `src/UI/main/BackButton.tsx`, `ModalBackButton.tsx`, `Modals/ModalHeader.tsx`, `navigations/TabLabel.tsx` | **Keep, restyle** | Correct RTL chevron mirroring must be verified |
| `src/utils/helpers/shieldReversed.png`, `importImages.ts` | **Delete / rebuild** | Khuta artwork |
| `README.md` | **Rewritten in S0** | Described the Khuta auth boilerplate; now describes this app, the dev-build requirement, the mock accounts and the non-negotiable rules |

---

## 3. Fixes the starter needs regardless of design

| # | Finding | Fix |
|---|---|---|
| B-01 | `authSlice` is not in `store.ts`, yet `app/_layout.tsx` dispatches `clearUser()` from it → silent no-op reducer | Register `auth`, `session`, `queue` reducers and the single API slice |
| B-02 | Tokens in AsyncStorage (plain `SharedPreferences` / unprotected app container) | `expo-secure-store` (Android Keystore / iOS Keychain). **Store the two tokens as separate keys** — SecureStore values are unreliable above ~2048 bytes, so never one JSON blob with the user object inside |
| B-03 | `axiosClient.ts` `console.log`s every request including the URL and body on every build | Gate all logging behind `__DEV__`; never log bodies (SNFR-PRIV-02: no student data in logs) |
| B-04 | The refresh path writes to AsyncStorage directly, duplicating `authService` | One `src/services/tokenStore.ts` owns token read/write; axios and the auth service both use it |
| B-05 | `AUTH_STORAGE_KEY = "@khuta/auth"` and `authStorage.ts` key `khuta.auth.signup-session` | Rename to `scanner.*`; delete the signup-session store |
| B-06 | `app.json` keeps `name`/`slug`/`scheme`/bundle id/package `com.khuta.passengerapp`, Khuta icons and splash | Rebrand (§4.1). Changing `slug`/`package`/`bundleIdentifier` **before** the first build avoids an EAS project mismatch later |
| B-07 | `I18nManager.forceRTL(true)` runs at module scope | Keep RTL as the default, but route it through the locale bootstrap so English is possible (SD-012: switching language reloads the app) |
| B-08 | `useEffect(..., [])` hides the splash even when `fontsLoaded` is false | Depend on `fontsLoaded`; use `SplashScreen.preventAutoHideAsync()` at module scope |
| B-09 | Fonts declared **twice** (config plugin + `useFonts`) | Keep the `expo-font` config plugin only (native-side, no JS wait) |
| B-10 | `tailwind.config.js` plugin uses `@apply` inside `addComponents` | Drop it; NativeWind handles class composition — `@apply` in a plugin is a web habit that silently no-ops for some properties |
| B-11 | No `.env.example`, no `app.config.ts`; `env.ts` throws on a missing variable at import time, so a missing `.env` is a white screen | Add `.env.example`; move the throw behind a readable startup error screen |
| B-12 | No `eas.json`, no build profiles, `android/`+`ios/` git-ignored (managed workflow) | Add `eas.json` (development / preview / production). Needed by **S10** (release build, real performance numbers, the config plugin's permission copy) and **S11** (getting the app onto the assistants' phones) — not by S6: `expo-camera` runs in Expo Go, scanning included |

---

## 4. Styling to clear — the exact list

> Rule for the implementing agent: after S1, a repo-wide search for the old brand must come back empty. Use whichever shell you have —
>
> **Git Bash** (available when Git for Windows is installed, which is what Claude Code prefers):
>
> ```bash
> grep -ri "khuta\|0061FF\|0F3A5F\|rubik\|tajawal\|خُطًى" . --exclude-dir=node_modules
> ```
>
> **PowerShell** (what Claude Code falls back to without Git for Windows):
>
> ```powershell
> Get-ChildItem -Recurse -File | Where-Object { $_.FullName -notmatch 'node_modules|\.git\\' } |
>   Select-String -Pattern 'khuta|0061FF|0F3A5F|rubik|tajawal|خُطًى'
> ```
>
> Either must return **nothing**.

### 4.1 Branding (`app.json`)

| Key | From | To |
|---|---|---|
| `name` / `slug` | `Khuta-Passenger-App` | `scanner-assistant` / app name `بوابة الحضور` ("Attendance gate") |
| `scheme` | `Khuta` | `kmscanner` |
| `ios.bundleIdentifier` | `com.khuta.passengerapp` | `com.karimmostafa.scanner` |
| `android.package` | `com.khuta.passengerapp` | `com.karimmostafa.scanner` |
| `userInterfaceStyle` | `light` | `light` (keep — V1 is light-mode with a dark scan surface) |
| `icon`, `adaptiveIcon`, splash | Khuta PNGs | New mark: the brand's title-block square on `sheet` white, `cyan-deep` rule |
| `plugins` | — | **add** `expo-camera` (with `cameraPermission` copy in Arabic), `expo-secure-store`; **remove** `@react-native-community/datetimepicker` if no date input survives |
| `android.edgeToEdgeEnabled` | `true` | keep — every screen must use `useSafeAreaInsets` (the scan screen draws under the status bar deliberately) |

Delete `assets/images/KhutaLogo.png`, `khutaIcon.png`, and replace `icon.png` / `splash-icon.png` / `favicon.png`.

### 4.2 Colour (`tailwind.config.js`, `src/configs/customDesign.ts`)

Delete the whole `theme.extend.colors` block (`primary.100/200/300 #0061FF…`, `accent.100`, `black.100/200/300`, `danger #F75555`) and the whole `customDesign` object (`main #0F3A5F`, `lightBlue`, `slightBlue`, `lightGrey`, `darkGrey`, `lightOrange`, `cardWhite`, `meduimGrey`, `lightYellow`, `meduimPurple`, `lightPurple`, `bgColor`, empty `error.main` / `pending.main`), plus `customStyle`.

Replace with the platform palette (`paper` `#F3F5F6`, `sheet` `#FFFFFF`, `ink` `#1A2633`, `graphite` `#4A5763`, `line` `#D3DAE0`, `line-strong` `#AEB8C2`, `cyan` `#1C4DB8`, `cyan-deep` `#102A5C`, `cyan-wash` `#E8EEFB`, `safety` `#F4B400`, status families) — one source of truth in `tailwind.config.js`, re-exported as typed JS constants for the places RN needs a raw value (tab bar, status bar, camera overlay). See `DESIGN_SYSTEM.md` §3.

Also delete the `plugins` block's three component classes (`.card-container`, `.white-card`, `.gray-button`) and every inline hex still in components: `#F2F3F5`, `#1F1F1F`, `#6B7280`, `#E5E7EB`, `#9CA3AF`, `#0061FF`, `#118EF7`, `#0E7C7B`, `#0F3A5F1A`.

### 4.3 Type (`tailwind.config.js`, `app.json`, `assets/fonts/`)

Delete all 13 Rubik + Tajawal files and both `fontFamily` groups. The brand pair is **already in the repository** at `assets/fonts/brand/` — six static TTFs, both licences and a README explaining their provenance and naming (added in S0, so S1 only has to wire them up):

| Family key (= filename stem) | Weight | Role |
|---|---|---|
| `Alexandria-SemiBold` | 600 | Screen titles, the verdict word, the tally |
| `Alexandria-Bold` | 700 | The verdict word at its largest |
| `IBMPlexSansArabic-Regular` | 400 | Body, inputs, captions |
| `IBMPlexSansArabic-Medium` | 500 | Labels, tab labels |
| `IBMPlexSansArabic-SemiBold` | 600 | Student names, card titles, headings |
| `IBMPlexSansArabic-Bold` | 700 | Emphasis |

The Website's woff2 files cannot be reused: React Native cannot load woff2, and they are additionally **subset by script** (`alexandria-arabic` / `alexandria-latin`), which RN cannot combine into one family. These files are full faces covering both scripts. Their internal names were rewritten so each file's family **and** PostScript name equal its filename stem — with the `expo-font` config plugin Android resolves a font by filename and iOS by PostScript name, and upstream those disagree (SD-021). Declare all six in the `expo-font` plugin and do **not** also call `useFonts` (B-09). See `assets/fonts/brand/README.md`.

### 4.4 Copy

Every Arabic string in the starter is Khuta's ("خُطًى", "نحو المسار", "منصة ذكية لحجز الرحلات بين المحطات داخل السودان بكل شفافية وأمان", "متابعة"). None survive. All new copy goes to `src/i18n/messages/{ar,en}.ts` — no literal in a component (SCN-GEN-02).

---

## 5. Dependencies to add

| Package | Why | Note |
|---|---|---|
| `expo-camera` | QR scanning (`CameraView` + `barcodeScannerSettings={{ barcodeTypes: ["qr"] }}` + `useCameraPermissions`) | **Requires a dev build**; one preview at a time; iOS supports QR only — which is all we need |
| `expo-secure-store` | Tokens (B-02) | Separate keys, `WHEN_UNLOCKED_THIS_DEVICE_ONLY` |
| `@react-native-community/netinfo` | Offline detection (SCN-GEN-05) | Drives the banner and the queue |
| `react-hook-form` + `zod` + `@hookform/resolvers` | Forms with the same schema discipline as the two web apps | Login, profile, password |
| `expo-haptics` | Already present — scan feedback | — |
| `expo-audio` | Optional scan beep (a noisy corridor beats a vibration) | Behind a setting, default on |
| `expo-localization` | Locale detection | — |
| `expo-updates` | `reloadAsync()` for the language switch (SD-012) | — |
| `@dev-plugins/react-query`-equivalent: none | — | RTK Query stays; no second data library (§44) |
| `jest-expo`, `@testing-library/react-native`, `jest` | Tests (S2) | — |
| Maestro (CLI, not npm) | Device e2e for SAC flows | Lighter than Detox on managed Expo |

**Deliberately not added:** a UI kit (Paper/UI Kitten/gluestack), `react-native-vision-camera` (expo-camera is enough and stays in the managed workflow), `redux-persist` (two small `SecureStore`/`AsyncStorage` reads at boot are clearer), a chart library, `react-native-mmkv` (would need a dev-client rebuild for no measurable gain at this scale), `expo-notifications` (SRS §10.2).

---

## 6. Target structure

```
app/                                   routes only — thin
  index.tsx                            cold start → login or tabs
  (auth)/sign-in.tsx · activate.tsx · set-password.tsx
  (root)/_layout.tsx                   auth guard + offline banner + server-clock sync
  (root)/(tabs)/_layout.tsx            4 tabs
  (root)/(tabs)/index.tsx              Home — active session
  (root)/(tabs)/scan.tsx               Scan
  (root)/(tabs)/students.tsx           Students
  (root)/(tabs)/profile.tsx            Profile
  (modals)/student/[bookingId].tsx     student sheet
  (modals)/profile/*                   personal-info · password · settings · help
  (modals)/sync-report.tsx             queue result
  no-network.tsx
src/
  features/                            auth · session · scan · roster · profile · queue
    <feature>/{api.ts,components/,schema.ts,hooks/}
  components/ui/                       Button · Field · Input · Badge · Card · Sheet · Skeleton · EmptyState · Avatar · Toast …
  components/scan/                     Viewfinder · VerdictCard · WindowGauge · ScanHistoryRow
  domain/                              types (Website DR-*), reason codes, pure rules (+ tests)
  services/                            apiClient · tokenStore · queueStore · serverClock · mock/
  i18n/                                provider · messages/{ar,en}.ts
  store/                               store · api · slices
  theme/                               tokens.ts (mirrors tailwind.config)
docs/                                  SRS · PRD · PHASES · PROGRESS · DECISIONS · DESIGN_SYSTEM · MARKET_RESEARCH · DUMMY_DATA · BOILERPLATE_AUDIT · agent/
```

`src/UI/` is renamed to `src/components/` and `src/api/` to `src/services/` + `src/features/*/api.ts` in S1, so the folder names match the other two apps and the feature-first rule in the engineering prompt.
