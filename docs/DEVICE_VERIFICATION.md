# Device Verification Backlog

| Item | Value |
|---|---|
| Purpose | Everything that **cannot be checked without a real phone**, deferred out of the build so coding can run unattended. This is the test session's worklist |
| Owner | Filled in by the build agent, phase by phase. Worked through by the **test session** (`PHASES.md` §3.1, pass 2) |
| Rule | A phase marked **🧪 built, not device-verified** in `PROGRESS.md` has its rows here. A phase becomes ✅ only when its rows are all signed off |

> **For the build agent:** after every phase, append that phase's rows here — including anything you *could not* confirm and anything you had to assume. Never mark a phase ✅ and never delete a row. If you notice something that belongs here mid-phase, add it immediately; the point of this file is that nothing is silently skipped.
>
> **For the test session:** work top to bottom. Each row says how to reproduce it. Record the result in the last column (`pass` / the defect). Items marked **⛔** are release blockers: the app must not reach an assistant's phone with one outstanding.

---

## How to set up for a verification pass

1. `cp .env.example .env` with `EXPO_PUBLIC_API_MOCKING=true`, then `npx expo start`, and open it in **Expo Go on a physical Android phone** (a simulator has no usable camera).
2. Mock accounts — `DUMMY_DATA.md` §2: `01000000001` / `scanner-demo` (normal) · `01000000002` + code `K7P2QX9M` (activation) · `01000000003` (deactivated).
3. The **dev clock panel** (long-press the Home title) is how you reach every scan-window state and the two-doors case without waiting for a real evening, and it lists the verdict fixtures as "scan this" buttons.
4. Print or display the QR fixtures from `DUMMY_DATA.md` §5. You need at least: a valid ticket, a wrong-session ticket, a cancelled one, and any non-ticket QR code.
5. For the items needing a **build** (marked 🏗), `npx eas build --profile preview --platform android` first. Everything else works in Expo Go.

---

## S1–S2 · Foundation

| # | Check | Requirement | How | Result |
|---|---|---|---|---|
| D-01 | The app boots to the sign-in screen on a physical phone, with the brand fonts actually rendering (not a system fallback) in Arabic **and** Latin | SUI-05, SD-021 | Look at a title and a body line; compare letterforms against `assets/fonts/brand/` | |
| D-02 | Arabic RTL layout is correct on every screen built so far; no mirrored-backwards chevrons | SCN-GEN-01, SNFR-I18N-02 | — | |
| D-03 | Safe areas correct on a phone **with** a notch and one **without**; nothing under the status bar or the gesture bar | SCN-GEN-04 | Two phones if you have them | |
| D-04 | Language switch reloads the app and comes back in English LTR with the session intact | SCN-GEN-03, SD-012 | Profile → Settings → language | |
| D-05 | Missing `.env` produces the readable startup error screen, not a white screen | B-11 | Rename `.env`, restart | |

## S3 · Auth & activation

| # | Check | Requirement | How | Result |
|---|---|---|---|---|
| D-06 ⛔ | Full activation: phone + `K7P2QX9M` → set password → lands on Home | SCN-AUTH-02, SAC-01 | Account `01000000002` | |
| D-07 | Wrong activation code shows the field error and the remaining attempts; the 6th attempt locks for an hour | SBR-13 | — | |
| D-08 ⛔ | Kill the app and reopen: lands on Home without retyping anything | SCN-AUTH-05, SAC-01 | Swipe away from the task switcher | |
| D-09 | Wrong password shows one generic message; 429 shows the remaining wait | SCN-AUTH-07 | — | |
| D-10 ⛔ | Deactivated account (`01000000003`) is signed out on the next request, caches cleared, reason shown on sign-in | SBR-01, SAC-10 | — | |
| D-11 | Keyboard: numeric keypad on the phone field, no covered input, return key chains fields, password manager offers to fill | SCN-AUTH-13 | — | |
| D-12 | Tokens are in SecureStore and nowhere else | SNFR-SEC-02 | `adb shell run-as <pkg> ls -R` on a debug build; confirm no token in SharedPreferences/AsyncStorage | |

## S4 · Components

| # | Check | Requirement | How | Result |
|---|---|---|---|---|
| D-13 ⛔ | **The `VerdictCard`, outdoors in daylight**, all five outcomes, at 100 % and 130 % font scale — readable at arm's length, shape + word + colour all present | DESIGN_SYSTEM §10.6, MP2 | Go outside with the phone. This is the product's single most important visual check | |
| D-14 | Every component at 360 / 390 / 412 px wide in Arabic and English; no clipped or overlapping text | SUI-02 | — | |
| D-15 | `BottomSheet`: swipe-to-dismiss, keyboard avoidance, RTL, safe areas, focus behaviour | DESIGN_SYSTEM §6 | — | |
| D-16 | 130 % OS font scale on the tab bar, roster row and window-gauge sentence | SNFR-A11Y-05 | Android: Settings → Display → Font size → largest | |
| D-17 | Touch targets ≥ 48 px in practice — no mis-taps next to destructive actions | SNFR-A11Y-04 | — | |

## S6 · Home

| # | Check | Requirement | How | Result |
|---|---|---|---|---|
| D-18 ⛔ | All four window states render correctly and the countdown ticks once a second without stutter | SCN-HOME-02, SAC-02 | Dev clock panel | |
| D-19 ⛔ | **Clock tampering:** set the phone's date forward two hours while the window is closed. The countdown changes; a scan is still refused `WINDOW_CLOSED` | SBR-03, SAC-02 | Phone Settings → Date & time → off automatic | |
| D-20 ⛔ | Two doors open: the picker appears, the choice sticks, the roster follows it | SCN-HOME-07, SAC-08 | Dev panel "force two open meetings" | |
| D-21 | Window closing while the app is open: Home updates within 30 s, Scan disables, toast fires | SCN-HOME-08 | Dev panel | |
| D-22 | Pull-to-refresh on Home and Students | SCN-GEN-11 | — | |

## S7 · Scan — the door

| # | Check | Requirement | How | Result |
|---|---|---|---|---|
| D-23 ⛔ | **Real QR reads:** a bright phone screen, a dim screen, a cracked screen, and a printed code | SCN-SCAN-02, SAC-03 | Four physical sources | |
| D-24 ⛔ | Scan-to-verdict **measured**, p95 ≤ 1 s, and ≥ 12 students/minute sustained | SNFR-PERF-03, G1 | Time 20 consecutive scans with a stopwatch | |
| D-25 ⛔ | Every verdict in the §7.4 table produces the right card and the right Arabic sentence | SCN-SCAN-07/08, SAC-05 | `DUMMY_DATA.md` §5 fixtures | |
| D-26 ⛔ | A non-ticket QR (any random code) is refused **with no network request** | SCN-SCAN-05 | Watch the dev network log | |
| D-27 ⛔ | Scanning the same ticket twice creates exactly one record and shows the first time + actor | SBR-06/07, SAC-04 | — | |
| D-28 ⛔ | **30 minutes of continuous scanning:** no crash, no thermal throttling, battery drain ≈ 15 % or less | SNFR-PERF-05 | Keep the screen on the camera, scan periodically | |
| D-29 ⛔ | Camera released on tab blur, on backgrounding, and when the window closes | SCN-SCAN-15, SC-07 | Watch the camera indicator / `adb logcat` | |
| D-30 | Torch toggle works; the control is hidden on a device without one | SCN-SCAN-10 | — | |
| D-31 | Haptics and the beep fire and match the three outcomes; the beep respects silent mode | SCN-SCAN-09 | — | |
| D-32 ⛔ | Camera permission: allow, deny, permanently deny (offer Settings), and revoke from OS settings while the app is open | SCN-SCAN-01, SAC-12 | — | |
| D-33 | Airplane mode mid-queue: the offline state appears within 2 s and scanning blocks clearly | SCN-GEN-05, SCN-SCAN-14, SAC-09 | — | |
| D-34 | Server unreachable mid-scan: the card says the student is **not** checked in, and Retry doesn't double-record | SNFR-REL-01 | Dev panel "force 500" | |

## S8 · Students & profile

| # | Check | Requirement | How | Result |
|---|---|---|---|---|
| D-35 ⛔ | **Manual check-in** from the roster produces a record indistinguishable from a scan | SCN-STU-07, SAC-06 | Student S4 | |
| D-36 ⛔ | **Undo** works within 5 minutes for your own check-in and is unavailable after, with the reason given | SBR-08, SAC-07 | Student S11 | |
| D-37 | Roster scrolls smoothly at 200 rows; search doesn't re-render the list per keystroke | SNFR-PERF-04, SCN-STU-08 | Seed 200 rows via the dev panel | |
| D-38 ⛔ | **No email address and no monetary amount anywhere in the app** | SCN-GEN-09, SNFR-PRIV-01 | Walk every screen and sheet | |
| D-39 | Long name (S7) and long department (S5) don't break any row, sheet or verdict card | SUI-02 | — | |
| D-40 | Call and WhatsApp actions open the right app with the right number | SCN-STU-06 | — | |
| D-41 | Phone change requires the password and rejects a number already taken | SCN-PRO-03, SAC-11 | — | |
| D-42 | Avatar: pick from library, take a photo, upload progress, failure + retry, remove | SCN-PRO-04 | — | |
| D-43 | Unsaved-changes guard fires on the back gesture, the close button and a tab switch | SCN-PRO-09 | — | |

## S9 · Offline queue (if built)

| # | Check | Requirement | How | Result |
|---|---|---|---|---|
| D-44 ⛔ | A queued scan is labelled "في الانتظار" and **never** reads as admitted | SCN-QUE-02 | Airplane mode | |
| D-45 ⛔ | Reconnecting flushes the queue and the sync report lists every outcome, rejections included | SCN-QUE-03/04, SAC-09 | — | |
| D-46 | The queue survives an app restart and holds no student data | SCN-QUE-01, SNFR-PRIV-03 | Inspect AsyncStorage | |

## Accessibility pass (all phases)

| # | Check | Requirement | How | Result |
|---|---|---|---|---|
| D-47 ⛔ | With **TalkBack on**, sign in, read the window state, find a student and check them in — end to end, without the camera | SNFR-A11Y-06, SAC-13 | Android → Accessibility → TalkBack | |
| D-48 ⛔ | Every verdict is announced aloud | SNFR-A11Y-02 | — | |
| D-49 | No unlabelled control anywhere; icon-only buttons all speak | SNFR-A11Y-01 | — | |
| D-50 | Contrast holds on the paper surfaces **and** the dark scan surface | SNFR-A11Y-03 | — | |
| D-51 | Reduced motion removes movement | SNFR-A11Y-07 | Android → Accessibility → Remove animations | |

## Needs an EAS build 🏗

| # | Check | Requirement | How | Result |
|---|---|---|---|---|
| D-52 ⛔ 🏗 | The **Arabic camera-permission prompt** from the config plugin — Expo Go shows Expo's generic text instead | SCN-SCAN-01, SD-022 | `preview` build | |
| D-53 🏗 | Branded icon, splash, adaptive icon and edge-to-edge | §4.1 of the audit | `preview` build | |
| D-54 ⛔ 🏗 | Performance re-measured on a build: cold start ≤ 2.5 s, camera ready ≤ 1.2 s, scan-to-verdict ≤ 1 s. Expo Go's numbers don't count | SNFR-PERF-01/02/03, SD-022 | `preview` build | |
| D-55 ⛔ 🏗 | Release build has no mock code, no mock credentials, no `console.*`, no secret | SNFR-SEC-08, SMK-06 | `grep` the bundle for `scanner-demo` and `services/mock` | |
| D-56 🏗 | APK ≤ 40 MB | SNFR-PERF-07 | — | |
| D-57 ⛔ 🏗 | Installs and runs on a **low-end** Android phone | SNFR-PERF-01, DoD | — | |

---

## Added by the build agent

*(rows noticed while building; same rules as above — never deleted, never silently skipped)*

### S1

| # | Check | Requirement | How | Result |
|---|---|---|---|---|
| D-58 | Cold start with **no stored session** lands on the bare sign-in screen with no flash of another screen; the splash hides only after the session check | SCN-AUTH-05, SD-027 | Fresh install, `npx expo start` | |
| D-59 | The six TTFs render with their **declared weights** — Alexandria 600 on titles, Plex Regular on body, `font-sans-bold` visibly bolder than `font-sans` — on Android **and** iOS if available (a weight that falls back looks identical to its neighbour) | SUI-05, SD-021 | Build a throwaway screen showing each `font-*` class, or read the S4 type specimen | |
| D-60 | Placeholder icon, splash and adaptive icon are visible and not distorted (Expo Go shows its own icon — needs a build) 🏗 | §4.1 of the audit | `preview` build | |
| D-61 | The tab bar's two placeholder tabs: labels in Plex Medium 13 px, active tint `cyan`, bar height 64 px + inset on a gesture-bar phone | DESIGN_SYSTEM §5 | — | |
| D-62 | `no-network` screen (reachable by URL `/no-network`): wording reads naturally, retry button is the safety-yellow primary, no "continue offline" action | SCN-GEN-05, SD-009 | Open the route manually | |
| D-63 | The placeholder icon art is **not** the final brand mark — product owner supplies the real icon and splash before S10 | SD-DEP | — | |
| D-64 | `expo-secure-store` read/write works on the phone (a token set then read back survives an app kill) — first exercised in S3, listed here because S1 wired it | SC-08 | S3 sign-in, then kill the app | |

### S2

| # | Check | Requirement | How | Result |
|---|---|---|---|---|
| D-65 | **First launch on a phone whose system language is English**: the app reloads once, comes back RTL in Arabic, and does not reload again (no loop) | SD-030, SCN-GEN-01 | Fresh install on an English-system phone; then kill and reopen | |
| D-66 | NativeWind classes actually apply on a device (`bg-paper`, `text-ink`, `font-title` visibly different from a default `Text`) — the boilerplate's `babel.config.js` uses `jsxImportSource: "nativewind"` **without** `nativewind/babel`; it was left as delivered. If styles do not apply, add the preset (a config fix, not an upgrade) | SUI-01 | Open the signed-out screen | |
| D-67 | Offline banner appears within 2 s of switching to airplane mode on Home and disappears on recovery; it is read out by TalkBack; it does **not** appear on a cold start while connectivity is still being probed | SCN-GEN-05 | Airplane mode toggle | |
| D-68 | Error screen: force a render error (a dev-only throw) → the branded screen shows in Arabic; "Try again" recovers; "Sign out" clears the session and lands on sign-in | SCN-GEN-10 | Temporarily throw in a screen | |
| D-69 | With `EXPO_PUBLIC_API_MOCKING=true` the app reaches the mock in Expo Go (`GET /assistant/me` after a manual token) — first exercised for real in S3 sign-in | SMK-01 | S3 | |
| D-70 | `Updates.reloadAsync()` works in **Expo Go** (it is used by the language switch and the first-launch reload); if it throws there, the switch needs a dev build | SD-012 | Settings → language (S8) or D-65 | |
| D-71 | `eas.json` is valid: `npx eas build:configure` is not needed, but `npx eas build --profile development --platform android` reaches the build queue (needs an Expo account — S10) 🏗 | B-12 | S10 | |

### S3–S5

| # | Check | Requirement | How | Result |
|---|---|---|---|---|
| D-72 | Sign in / activate / set password on a phone: keyboards, return-key chaining, no covered field, RTL, Arabic-Indic digits accepted | SCN-AUTH-13 | `01000000001`/`scanner-demo`; `01000000002` + `K7P2QX9M` | |
| D-73 | Dev gallery (Profile/Home → Component gallery): look at every component in AR and EN, 360/390/412 px, 130 % font | D-13…D-17 | open `/gallery` | |
| D-74 | **Dev panel** (`/dev-panel`): all five clock presets give the right Home-relevant state; two doors; offline/500 switches; each fixture shows the right card | SMK-03 | open `/dev-panel` | |
| D-75 | Hermes: `Intl` is not used for time; Cairo times show correctly when the phone is set to another time zone | cairo.ts | change phone zone | |
| D-76 | The centre phone in `src/config/centre.ts` is a placeholder — replace before S10 | SCN-AUTH-09 | — | |

### S7

| # | Check | Requirement | How | Result |
|---|---|---|---|---|
| D-77 | A response lost on the way back after the server recorded an admission: the assistant never sees the "admitted" card (late reply is dropped once the card was cleared). Confirm the roster still shows the student and nothing double-records | SBR-07 | Dev panel slow 4 s, scan, background the app | |
| D-78 | The 4-second "can't read it?" hint appears and clears when a card opens (its timer has no automated test) | SCN-SCAN-11 | Point the camera at nothing | |
| D-79 | A code held in front of the camera never re-fires after the card closes | SCN-SCAN-04 | Hold a ticket still for 10 s | |
| D-80 | Camera permission flows incl. "blocked → Settings" return without a crash | SAC-12 | Deny twice, then allow in OS settings | |

### S8

| # | Check | Requirement | How | Result |
|---|---|---|---|---|
| D-81 | Roster scrolls smoothly with a long name and the longest department; search and chips feel instant | SNFR-PERF-04 | Students tab, dev panel demo state | |
| D-82 | Language switch from Profile -> Settings reloads into English LTR and keeps the session | SCN-GEN-03 | Settings | |
| D-83 | Student sheet on a small phone with the keyboard: nothing covered; Call and WhatsApp open the right app | SCN-STU-06 | — | |
| D-84 | ~~Not built~~ **Built in F2** — see D-108…D-116 (avatar upload, phone change with password re-auth, unsaved-changes guard, scan sound/haptics/torch/keep-awake settings, copy-reference) | SCN-PRO-03/04/07/09 | — | |

### S10 (headless half done; the rest needs builds and phones)

| # | Check | Requirement | How | Result |
|---|---|---|---|---|
| D-85 | Run `npm run check:release` on the CI machine and again on the EAS `preview` APK (`unzip` + grep the bundle): no mock, fixtures, dev panel, request log | D-55, SMK-06 | script | |
| D-86 | Maestro flows `.maestro/sac01-sign-in`, `sac01-activate`, `sac06-manual-checkin` pass on a **development build** on a phone, in Arabic and English | SAC-01/06/07 | `maestro test .maestro/` | |
| D-87 | Two physical devices, one low-end: cold start, camera ready, 200-row roster, 30-min thermal run, APK size | SNFR-PERF-* | `preview` build | |
| D-88 | TalkBack end to end (sign in, read window, find a student, check in); every verdict announced; 130 % font scale on every screen | SAC-13 | — | |
| D-89 | The printed one-page Arabic guide (`docs/ASSISTANT_GUIDE_AR.md`) read by a real assistant: anything they did not understand is a copy defect | training | — | |

### S9

| # | Check | Requirement | How | Result |
|---|---|---|---|---|
| D-90 | Airplane mode with the camera live: a ticket gives a neutral "في الانتظار" card, haptic, nothing that reads as admitted; the counter does NOT move | SCN-QUE-02, SAC-09 | Scan with airplane mode on | |
| D-91 | Turn airplane mode off: the queue sends by itself within seconds; Home strip count drops; the sync report lists every refusal with name and reason | SCN-QUE-03/04 | — | |
| D-92 | Kill the app with scans queued, reopen offline: the strip still shows them (queue survives restarts) | SCN-QUE-01 | — | |
| D-93 | Inspect app storage on a debug build: the queue holds only clientScanId/payload/meetingId/scannedAt | SNFR-PRIV-03 | `adb run-as` | |
| D-94 | Sign out with scans waiting shows the warning; the offline banner appears within 2 s on the Scan screen too (it is not shown on the dark scan surface itself) | SCN-QUE-05, SCN-GEN-05 | — | |

### F1 — fixes and design continuation (2026-12-12)

| # | Check | Requirement | How | Result |
|---|---|---|---|---|
| D-95 | Hold one ticket in front of the camera for 10 s: **one** haptic for the verdict, then silence; same for a non-ticket QR (one error buzz, not a continuous one). The screen does not stutter while the code stays in view | SCN-SCAN-04/09 | Real camera | |
| D-96 | Home with a door open, then dev panel → force offline (or 500) and wait 30 s: the meeting, tally and **Start scanning stay on screen**; only a first load with nothing cached shows the error state. Same on Students | SCN-GEN-05, SCN-HOME-03 | Dev panel | |
| D-97 | Queue ~30 scans offline, go online with dev panel → force 500 switched on after the first batch: the remaining scans are retried on their own (backoff), and the sync report still lists the rejections from the first batch | SCN-QUE-03/04 | Dev panel + airplane mode | |
| D-98 | Open the Scan tab on a cold start with no signal: a skeleton, then "couldn't load" with Retry — never "scanning is closed" | SCN-SCAN-13, SCN-GEN-06 | Airplane mode | |
| D-99 | Students search with an Arabic keyboard: typing the phone in Arabic digits (٠١٠…) finds the student | SCN-STU-04 | — | |
| D-100 | Student sheet after your own check-in: the Undo button disappears by itself when the 5 minutes run out, with the sheet open | SBR-08 | Dev panel clock | |
| D-101 | **Babel change:** `react-native-reanimated/plugin` was removed from `babel.config.js` (babel-preset-expo adds the worklets plugin). `npx expo start -c`; the app builds, navigation/gesture animations work, no "worklet" errors in the log | build | `-c` clears the cache | |
| D-102 | Window closed (dev panel 08:35 / 15:30): Home shows **Open the students list** under the rule; Scan shows it as its primary action with "Home" under it. Check the spacing of the ghost "Home" button under the empty state (uses `-mt-8`) | SCN-HOME-04, SCN-SCAN-13 | Dev panel | |
| D-103 | Scan, idle for 4 s: a dark bar "لا يقرأ؟ ابحث عن الطالب في القائمة" with a search icon; tapping it opens Students with the **keyboard up in the search field** | SCN-SCAN-11 | — | |
| D-104 | Scan a ticket, go Home: the recent-scan row is tappable (chevron) and opens Students with **that student's sheet open**; a queued row is not tappable. A student scanned at the other door shows the search filled with their reference | SCN-HOME-05 | Two doors in the dev panel | |
| D-105 | Check a student in on phone A, switch phone B to another tab and back to Students: the student has moved to "arrived" without waiting for the 60 s poll | SCN-STU-09 | Two phones, or dev panel manual check-in | |
| D-106 | Fresh install, no dev panel: the mock starts on Sat 24 Oct 2026 10:12 with two doors open; A2 (`01000000002` / `K7P2QX9M`) activates | SD-039 | Expo Go | |
| D-107 | **RTL in Expo Go:** Expo's docs say RTL is disabled in Expo Go before SDK 58 and Expo Go resets RTL preferences — if the Arabic layout is LTR in Expo Go, re-check D-04/D-65 on a **development build** before treating it as a defect | SCN-GEN-01, SD-030 | Expo Go vs dev build | |

### F2 — profile, scan settings, beep (2026-12-12)

| # | Check | Requirement | How | Result |
|---|---|---|---|---|
| D-108 | Each verdict plays its tone (admitted: rising pair · already: two beeps · refused: low pair · queued/not recorded: one soft note), at the phone's media volume, and **not louder than the room needs** — judge at a real door | SCN-SCAN-09 | Dev panel fixtures, Expo Go | |
| D-109 | Settings → each switch: sound off = silent; haptics off = no vibration; torch on = torch lit when the camera opens (and still toggleable); keep-awake off = the screen dims while scanning. Kill and reopen the app: the choices are kept | SCN-PRO-07 | — | |
| D-110 | Android permissions of a build (`aapt dump permissions` or Settings → Apps): **no microphone**. Photo/camera prompts show the Arabic texts | SD-044 | EAS `preview` build | |
| D-111 | Personal info → photo: choose from photos (square crop), take a photo, remove; spinner on the photo while uploading; airplane mode → "Couldn't upload" with Retry that works without picking again; a >2 MB or GIF image is refused before upload | SCN-PRO-04 | Expo Go | |
| D-112 | Change the phone: the password field appears only after the number changes; wrong password → field error; `01000000003` (another assistant) → "belongs to another assistant"; success → toast; on a second phone signed in as the same assistant, that phone is signed out | SCN-PRO-03, SBR-14 | Two phones | |
| D-113 | Type in Personal info or Change password, then press back / Android back / swipe: "Discard changes?" with Keep editing and Discard; Save leaves without asking; no prompt when nothing was typed | SCN-PRO-09 | — | |
| D-114 | Student sheet → copy icon: toast "Copied"; paste in WhatsApp gives exactly the reference | SCN-STU-06 | — | |
| D-115 | Help → Copy diagnostics: paste it — device, OS, version, clock offset, queue, last sync; **no student name, phone, token or QR** | SCN-PRO-08, SNFR-PRIV-02 | — | |
| D-116 | With a profile screen open, dev panel (or a second phone) revokes this device / deactivates the assistant: the screen goes to sign-in at once with the reason | SCN-AUTH-06, SAC-10 | Dev panel | |

## Defects found

*(the test session appends here; one row per defect, with the D-id it came from, so the build session can fix them in one pass)*

| D-id | Defect | Requirement broken | Severity | Fixed in |
|---|---|---|---|---|
| | | | | |
