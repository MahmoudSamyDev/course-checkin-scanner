# Implementation Plan & Phases — Assistant Scanner app V1

| Item | Value |
|---|---|
| Version | 1.0 |
| Date | 2026-10-04 |
| Sources | `SRS.md` · `PRD.md` · `DESIGN_SYSTEM.md` · `MARKET_RESEARCH.md` · `BOILERPLATE_AUDIT.md` · `DEVICE_VERIFICATION.md` · `../SYSTEM.md` |
| Status | S0–S4 done (docs + design system). Next: **S1 — Clear the boilerplate** |
| Audience | A coding agent (Claude Code, Sonnet) working one phase at a time. `AGENTS.md` §5 points here; `PROGRESS.md` tracks status |

This is the **authoritative phase list**. Do not reorder it, do not start a phase before its predecessor's exit criteria are met, and do not build anything that isn't in a phase without logging a decision.

---

## 1. Current state (2026-10-04)

| Area | State |
|---|---|
| Documents | SRS, PRD, MARKET_RESEARCH, DESIGN_SYSTEM, BOILERPLATE_AUDIT, DUMMY_DATA, PHASES, PROGRESS, DECISIONS, `AGENTS.md`, `CLAUDE.md`, `docs/agent/*` — **done** |
| Code | The user's Expo boilerplate, unmodified: Expo SDK 54, RN 0.81.5, React 19.1, expo-router 6, NativeWind 4.1 + Tailwind 3.4, Redux Toolkit + RTK Query over axios, Khuta branding throughout |
| Backend | **Does not exist.** Website Phase 8 (database + booking backend) is pending, then the check-in API (SRS §7.6). The app is built against the mock transport until S11 |
| Dashboard | D0–D9 done; D10 (assistants) next. "Issue activation code" and device revocation are a later Dashboard phase (SD-DEP-03) |
| Build | No EAS config, no build. `expo-camera` runs in Expo Go, so S6–S9 need only `npx expo start` and a phone with Expo Go. An EAS build is an **S10** deliverable (release build, real latency and thermal numbers, the config plugin's Arabic permission copy) and an **S11** necessity (installing on the assistants' phones) |

### Facts that shape the plan

1. **Expo Go can scan.** `expo-camera` is bundled in Expo Go (SDK 54 "Included in Expo Go"), so the whole scan flow is developed with `npx expo start` on a real Android phone. Four things Expo Go cannot show you, all of which land in S10: the config plugin's Arabic camera-permission string (iOS falls back to Expo's generic prompt), the branded icon and splash, the `kmscanner://` scheme, and release-representative performance — Expo Go's dev runtime is not a fair basis for the ≤ 1 s scan-to-verdict and 30-minute thermal targets.
2. **One camera preview at a time, iOS is QR-only, the code should fill the frame on Android** (Expo SDK 54 camera reference) — hence unmount-on-blur (SCN-SCAN-15) and a 240 px viewfinder.
3. **`expo-secure-store` is unreliable above ~2048 bytes** — two short token keys, never one JSON blob (SC-08).
4. **The device clock is user-settable.** The scan window is a server decision; the client only renders a countdown from a server-time offset (SBR-02/03).
5. **React Native cannot flip layout direction live.** Switching language reloads the app (SCN-GEN-03, SD-012).
6. **RN cannot load woff2**, and the Website's woff2 files are also subset by script. The six brand TTFs are therefore already in `assets/fonts/brand/`, with their internal names normalised so iOS and Android resolve them identically (SD-021). S1 only wires them into `app.json` and `tailwind.config.js`.
7. **NativeWind 4.1 needs Tailwind 3.4**, not v4 — so the tokens are shared with the other two apps by *value*, not by file.

---

## 2. Screen & route map

| Route | Screen | Key components | Phase |
|---|---|---|---|
| `/` | Cold start, session restore | Splash, `Skeleton` | S3 |
| `/(auth)/sign-in` | Sign in | `Field`, `Input`, `Button`, `ScreenHeader` | S3 |
| `/(auth)/activate` | Activation code | `CodeInput`, `Field`, `Button` | S3 |
| `/(auth)/set-password` | First password | `Field`, `Input` (password rules) | S3 |
| `/(root)/(tabs)/` | **Home** | `TitleBlock`, `WindowGauge`, `Tally`, `Button`, recent-scans list, door picker `BottomSheet` | S6 |
| `/(root)/(tabs)/scan` | **Scan** | `Viewfinder`, `ScanControls`, `VerdictCard`, permission states | S7 |
| `/(root)/(tabs)/students` | **Students** | search `Input`, `Chip` row, `FlatList` of `ListRow`, `Skeleton`, `EmptyState` | S8 |
| `/(root)/(tabs)/profile` | **Profile** | identity card, `ListRow`s, `ConfirmSheet` | S8 |
| `/(modals)/student/[bookingId]` | Student sheet | `BottomSheet`, attendance list, call/WhatsApp, check-in / undo | S8 |
| `/(modals)/profile/personal-info` | Personal info | `Field`s, avatar picker, password re-auth | S8 |
| `/(modals)/profile/password` | Change password | `Field`s | S8 |
| `/(modals)/profile/settings` | Settings | toggles, language | S8 |
| `/(modals)/profile/help` | Help | contact actions, version, diagnostics | S8 |
| `/(modals)/sync-report` | Queue sync report | result list | S9 |
| `/no-network` | Cannot start offline | `EmptyState` | S3 |

```mermaid
flowchart TD
    A["/ cold start"] -->|tokens + /me ok| T[Tabs]
    A -->|no tokens| L["/(auth)/sign-in"]
    L -->|first time| AC["/(auth)/activate"] --> SP["/(auth)/set-password"] --> T
    L -->|password| T
    T --> H[Home]
    T --> S[Scan]
    T --> R[Students]
    T --> P[Profile]
    H -->|Start scanning<br/>window open only| S
    S -->|can't scan| R
    R --> SD[Student sheet]
    SD -->|manual check-in| R
    P --> PM[Profile modals]
```

---

## 3. Phases

### 3.1 Two passes: build-ahead, then device verification

The product owner builds unattended and verifies later. So every phase below is delivered twice over:

```
pass 1 — BUILD-AHEAD (no phone)                  pass 2 — DEVICE VERIFICATION (later session)
S1 → S2 → S3 → S4 → S5 → S6 → S7 → S8 → S9       docs/DEVICE_VERIFICATION.md, top to bottom
typecheck · lint · Jest against the mock         real QR codes · daylight · TalkBack · timings
every phase ends 🧪, never ✅                     a phase becomes ✅ when its rows pass
deferred checks appended to DEVICE_VERIFICATION   defects logged, then one fix phase
```

What survives into pass 1 unchanged: all the code, **all the Jest unit and component tests** (they run headless against the mock), every state, every label, every accessibility attribute. What moves to pass 2: anything needing eyes, a camera, a thumb or a stopwatch — `docs/DEVICE_VERIFICATION.md` enumerates all 57 items up front, so the agent appends to a known list rather than inventing one.

The exit criteria in §3 are written for the full job. In build-ahead mode read each one as **"the headless part now, the rest as a D-row"**.

Why the tests stay: they are the only guardrail left when no human is watching. A phase that typechecks and passes its component tests is wrong in ways a human will catch; a phase with neither is wrong in ways nobody will catch until the door is full of students.

**The one checkpoint worth keeping.** Nine unverified phases compound: a flaw in S4's components is inherited by every screen after it. Stop after **S5** and spend ten minutes looking at the app (Expo Go, no formal pass) before letting S6–S9 run. One interruption, and it catches a bad foundation before four phases are built on it.

---

Status: ⬜ not started · 🔄 in progress · 🧪 built, not device-verified · ✅ done (device-verified) · ⚠️ done with notes · ⛔ blocked

| # | Phase | Key deliverables | Requirements | Exit criteria | Status |
|---|---|---|---|---|---|
| **S0** | **Setup & agent memory** | Skills copied to `.claude/skills/`, `AGENTS.md`, `CLAUDE.md`, `docs/agent/*`, `../SYSTEM.md` updated | — | An agent can start work from `AGENTS.md` alone | ✅ |
| **S1** | **Clear the boilerplate** | Every deletion and rename in `BOILERPLATE_AUDIT` §2/§4, the 12 fixes in §3, the target structure in §6, rebranded `app.json`, the brand fonts wired up, tokens in `tailwind.config.js` + `src/theme/tokens.ts` (`.env.example` and the font files landed in S0) | SC-01, SC-09, B-01…B-12 | the brand search in `BOILERPLATE_AUDIT` §4 returns nothing (Git Bash **or** PowerShell form); app boots to a bare signed-out screen; typecheck + lint pass | ⬜ |
| **S2** | **Foundation & toolchain** | `eas.json` (development/preview/production) written but not yet built, Expo Go running on a real Android phone, Jest + `@testing-library/react-native`, ESLint rules (no raw hex, no `left`/`right`, a11y), Prettier, Maestro installed, i18n provider + `ar`/`en` message files, store wiring (auth · session · queue · one API slice), `apiClient` + `tokenStore` + `serverClock`, the **mock transport** skeleton, `OfflineBanner`, error boundary | SCN-GEN-01…04, 08, 10, SMK-01/04/05, SNFR-MNT-01/04/06, B-01…B-05 | The app runs on a physical phone via Expo Go, shows an Arabic shell, `npm test` runs, the mock answers `GET /assistant/me` | ⬜ |
| **S3** | **Auth & activation** | Sign in (phone + password), activate (phone + code), set password, cold-start restore, single-flight refresh, sign-out, 401/`ASSISTANT_INACTIVE`/`DEVICE_REVOKED` handling, rate-limit messaging, `/no-network` | SCN-AUTH-01…11, 13, SBR-13…15, SAC-01, SAC-10 (client side) | SAC-01 passes on the device against the mock, including kill-and-reopen; all three mock accounts behave per SMK-05 | ⬜ |
| **S4** | **Design system in code** | Already specified in `DESIGN_SYSTEM.md`; this phase **implements** it: every component in §6, each with its states, both locales | DESIGN_SYSTEM §6, SCN-GEN-06/07, SNFR-A11Y-* | Every component seen on a device in AR and EN at 360/390/412 and at 130 % font scale; `VerdictCard` checked **outdoors in daylight** (§10.6) | ⬜ |
| **S5** | **Mock data & contract** | `DUMMY_DATA.md` seeded into the mock: assistants, instructor, courses, sessions, meetings, students, bookings, tickets, check-ins; every endpoint in SRS §7.3; the **dev clock panel** (SMK-03); domain types + pure rules with unit tests (window state, verdict mapping, attendance wording, phone normalisation, payload shape) | SMK-01…06, SDR-01…06, SNFR-MNT-03 | Every endpoint answers with the right shape and error codes; the clock panel can put the app in all four window states; domain unit tests green. **Review point M1** (shell + components + auth) | ⬜ |
| **S6** | **Home — the active meeting** | `GET /checkin/active` wired, `TitleBlock`, `WindowGauge` with a server-time countdown, `Tally` with 30 s polling, primary action, recent scans, no-meeting state, **door picker** for simultaneous meetings, window-closed state, pull-to-refresh | SCN-HOME-01…08, SCN-NAV-02/03, SBR-02/03/04, SAC-02, SAC-08 (part) | SAC-02 passes **including the clock-tampering check**; all four window states and the two-door case verified with the dev panel | ⬜ |
| **S7** | **Scan — the door** | Camera permission in context with all four outcomes, `Viewfinder`, continuous scanning with repeat suppression, on-device shape check, `POST /checkin/confirm` with idempotency, `VerdictCard` for all five outcomes, reason-code copy, haptics + sound, torch, counter, 4 s manual hint, unmount-on-blur, offline block, unreachable-server retry | SCN-SCAN-01…16, SBR-05/06/07/10, §7.4, SAC-03, SAC-04, SAC-05, SAC-12 | SAC-03/04/05/12 pass **on a real phone with real printed and on-screen QR codes**; scan-to-verdict measured ≤ 1 s p95 against the mock's latency; 30 minutes of continuous scanning without a thermal or battery problem | ⬜ |
| **S8** | **Students, student sheet & profile** | Roster list with search/filter/sort, 72 px rows, skeletons and the three empty states, 60 s polling, student sheet with per-meeting attendance and call/WhatsApp, **manual check-in**, **undo within 5 min**, profile identity card, personal info (email, avatar, phone with re-auth), change password, settings, help, sign-out and sign-out-all, unsaved-changes guards | SCN-STU-01…11, SCN-PRO-01…09, SBR-08/09/12, SAC-06, SAC-07, SAC-11 | SAC-06/07/11 pass; the roster renders 200 rows at 60 fps; nothing in the UI shows an email or an amount. **Review point M2** (the door works end to end) | ⬜ |
| **S9** | **Offline queue** (Should) | `queueStore`, queued verdict, Home queue strip, `POST /checkin/sync` in batches of 25, backoff, sync report, 24 h expiry, sign-out guard | SCN-QUE-01…06, SCN-SCAN-14, SAC-09 | SAC-09 passes with airplane mode on a device; the queue holds no student data; a queued scan is never shown as admitted | ⬜ |
| **S10** | **QA, accessibility & hardening** — *pass 2 lives here; run it after the device-verification backlog* | **The first EAS builds** (`development` for native-config checks, `preview` for the real thing), full Maestro suite for SAC-01…14 in both locales, TalkBack pass, 130 % font-scale pass, low-end device pass, performance pass **on a build** (cold start, camera ready, scan latency, 200-row list, 30-minute thermal run), native-config checks only a build can show (the Arabic camera-permission prompt on iOS, icon, splash, edge-to-edge), security pass (no secret in the bundle, no mock code, no `console.*`, tokens in SecureStore only), README + a one-page Arabic assistant guide | every SNFR-*, SAC-01…14 | All SAC pass on two physical devices; the release APK contains no `scanner-demo` and no mock module; the Definition of Done in SRS §13.4 is met for every feature | ⬜ |
| **S11** | **Real API switch** | Shared payload types/Zod with the backend, contract tests run against both the mock and the real API, `EXPO_PUBLIC_API_MOCKING=false`, real activation codes from the Dashboard, device revocation verified, a **first live meeting with the printed roster in reserve** | SRS §7.3/7.6, SD-DEP-01/02/03 | Every SAC passes against the real backend; one real meeting admitted end to end; check-ins visible in the Dashboard | ⬜ (blocked on the backend) |
| **S12** | **Final review & hand-off** | Independent senior review (a fresh agent that hasn't seen the implementation, given the SRS IDs), fixes, final phase report, client walkthrough, assistant training sheet | `agent/quality.md` §5 | DoD complete; the client signs off | ⬜ |

**Review points:** after **S5** (M1 — the owner sees the app, the components and sign-in on a device) and after **S8** (M2 — the owner watches a dry run of a whole door on fake data). Work continues through them unless he asks for changes.

**Hard gates:** S5's mock before S6 · S4's `VerdictCard` before S7 · S8's manual path before the first live meeting · S10's EAS build before S11 (nobody can install the app without one). An Expo account is needed by S10, not before.

---

## 4. How each phase is run — the loop, made concrete

Every feature phase (S6–S9) follows the same nine steps. This is `AGENTS.md` §5.2 in detail.

1. **PREPARE.** List the phase's SCN-/SBR-/SAC- IDs in `PROGRESS.md`. Read the SRS sections they live in and the `docs/agent/` files for the phase (`AGENTS.md` §5.1).
2. **BRIEF.** Write the screen brief (`agent/design.md` §2) into `PROGRESS.md`: the one question, the primary action, the hierarchy, the states, the IDs. One screen, one question (MP1).
3. **WIREFRAME.** An ASCII wireframe at 360 px, in Arabic, next to the brief. Check it against `DESIGN_SYSTEM.md` §7 and the anti-default table §2. Redraw anything that reads like a template.
4. **CONTRACT.** Add the types to `src/domain/`, the endpoints to `src/features/<x>/api.ts` (RTK Query, with tags), the mock handlers to `src/services/mock/`, and the business rules as **pure functions in `src/domain/` with unit tests** — exactly per SRS §7.3/§7.4. Never let a rule live in a component.
5. **STATES FIRST.** Build the loading skeleton at the real layout size, then empty, then error, then permission/offline — **then** the populated view. A screen whose states came last always has a spinner where a state should be.
6. **INTERACTIONS.** Sheets, forms (React Hook Form + Zod), server-error mapping onto fields, toasts, confirmations, haptics.
7. **DEVICE PASS.** Install on a real phone. Arabic and English, 360 / 390 / 412 px, 130 % font scale. Take screenshots and **look at them**. The scan screen is also checked in daylight.
8. **ACCESSIBILITY PASS.** TalkBack: every control labelled, every verdict announced, the whole flow completable without the camera.
9. **REVIEW · TRACE · RECORD · REPORT.** Self-review (`agent/quality.md` §2), traceability rows, decisions in `DECISIONS.md`, a phase report in `PROGRESS.md`, local commit (`feat(scanner-s7): scan flow and verdicts`).

### S4 component build order

Build in this order, because each depends on the one before:

1. Tokens (`tailwind.config.js` + `src/theme/tokens.ts`) and the font loading — then verify a single styled `Text` on a device before anything else.
2. `Button`, `IconButton`, `Badge`, `Skeleton`, `Toast`.
3. `Field`, `Input` (all keyboard types, password toggle), `CodeInput`, `Chip`.
4. `Card`, `TitleBlock`, `ListRow`, `Avatar`, `EmptyState`, `ScreenHeader`, `OfflineBanner`.
5. `BottomSheet` and `ConfirmSheet` — the riskiest piece (keyboard avoidance, swipe-to-dismiss, RTL, safe areas). Do it before anything depends on it.
6. `WindowGauge` and `Tally` — the two signature data components.
7. **`VerdictCard`** — build last and treat it as a design deliverable: all five outcomes, on a device, outdoors, at 130 % font scale, with TalkBack. Everything in S7 is built around it.
8. `Viewfinder` and `ScanControls` (visual only; the camera arrives in S7).

### S1 clean-up order

Deleting in the wrong order breaks the app and makes the next step hard to debug. Do it like this:

1. Branch: `chore/clear-boilerplate`. Commit after each numbered step.
2. **Rebrand `app.json`** (name, slug, scheme, bundle id, package, icons, splash, plugins) — before the first native build, so EAS never registers the Khuta identifiers.
3. **Fonts:** delete the 13 Rubik/Tajawal files, move the six TTFs from `assets/fonts/brand/` into the plugin declaration in `app.json`, remove `useFonts` from `app/_layout.tsx`, fix the splash-hide effect (B-08/B-09). The files and their licences are already in the repo — read `assets/fonts/brand/README.md` before touching them.
4. **Tokens:** rewrite `tailwind.config.js` (colours, fonts, no `@apply` plugin), add `src/theme/tokens.ts`, delete `src/configs/customDesign.ts`.
5. **Delete screens** per `BOILERPLATE_AUDIT` §2 — sign-up, every OTP screen, the password-reset chain, `SetupProfile`, `accountSure`, `AccountCreationDone`, `DeleteAccountPerminantly`, the notification modal and its components, `RateAppModal`, `DocumentCaptureInput`, `UploadFile`, Khuta images and `importImages.ts`.
6. **Rename folders** to the target structure (§6 of the audit): `src/UI` → `src/components`, `src/api` → `src/services` + `src/features/*/api.ts`, `src/configs` → `src/config`. Fix `@/*` imports in one pass; typecheck after.
7. **Fix the store** (B-01): register `auth`, `session`, `queue` and the single API slice.
8. **Fix tokens storage** (B-02/B-04/B-05): one `src/services/tokenStore.ts` over `expo-secure-store`, two keys, used by both axios and the auth service; rename every `khuta.*` storage key.
9. **Strip logging** (B-03): all request logging behind `__DEV__`, never a body.
10. **Copy:** move every surviving Arabic string into `src/i18n/messages/ar.ts` with an `en.ts` counterpart (the provider lands in S2; for now a plain object and a `t()` shim is enough).
11. Run the grep in the S1 exit criteria. Then `npm run typecheck && npm run lint`.

---

## 5. Data & mock plan

- **Seed:** `DUMMY_DATA.md` — the same instructor, courses, locations and sessions as the Website/Dashboard placeholder data, plus 3 assistants, ~40 students across 3 sessions, bookings in every status, tickets in every state, and some existing check-ins. Deterministic seed, so screenshots and tests are stable.
- **Clock:** the mock uses the real clock by default; the **dev clock panel** (SMK-03) offsets it so any window state and the two-door case can be demonstrated in ten seconds. This is the single most useful development tool in the project — build it in S5, not later.
- **Rules:** window state, verdict evaluation (SRS §7.4 in order), attendance wording and seat/attendance maths live in `src/domain/` as pure functions with tests, and the mock handlers call the same functions — so the backend team can port them and the app and mock can never disagree.
- **Contract tests (S11):** one test file asserts the shape of every response in SRS §7.3; it runs against the mock in CI and against a staging backend by changing one environment variable.

---

## 6. Testing strategy

| Level | Tool | What it covers | Phase |
|---|---|---|---|
| Unit | Jest | `src/domain/*`: window state, verdict order, attendance wording, phone normalisation (`01X` ⇄ `+201X`), payload shape, queue ordering and expiry, server-clock offset | S5 onward, with the code |
| Component | Jest + `@testing-library/react-native` against the mock | Each screen's five states; each form's validation and server-error mapping; the verdict card's five outcomes; the roster's search and filters; repeat-scan suppression | S3 onward |
| Device e2e | Maestro | SAC-01…14, both locales, on a physical Android device (Expo Go through S9, an EAS build in S10) | S7 onward, full suite in S10 |
| Manual, non-negotiable | A real phone | Daylight legibility, real printed and on-screen QR codes, a cracked screen, 30 minutes of continuous scanning, TalkBack, 130 % font scale, airplane mode mid-queue | Each phase's step 7–8 |

Tests are written for business-critical behaviour only: authentication, the window rule, the verdict order, idempotency, manual check-in, undo, and the queue. No tests written to raise a coverage number.

---

## 7. Risks and how the plan absorbs them

| Risk | Where it bites | Mitigation in the plan |
|---|---|---|
| EAS/Expo account friction (account, credentials, build queue) | S10, S11 | `eas.json` is written in S2 so only the build itself is left; S6–S9 need nothing but Expo Go, so the account is never on the critical path until S10 |
| Backend late | S11 only | Contract-first; the mock implements §7.3 completely; S1–S10 are independent |
| Mock drifts from the backend | S11 | One contract document, shared domain functions, contract tests |
| The verdict card doesn't read in sunlight | S7 and the whole product | It is built in S4, before the scan flow, and signed off outdoors |
| Continuous camera drains or overheats phones | S7 | Unmount on blur, 240 px viewfinder, repeat suppression, a measured 30-minute run in S7's exit criteria |
| RTL regressions in a dark surface | S7, S10 | Logical styles only, ESLint on `left`/`right`, both locales checked every phase |
| Scope creep into a mini-dashboard | S6, S8 | SRS §10.2 is the fence; the privacy rules (SNFR-PRIV-01) make extra data a defect, not a feature |
| The first live evening goes wrong | S11 | The Dashboard's printed roster in reserve; both assistants trained; the owner present; a dry run already done at M2 |
