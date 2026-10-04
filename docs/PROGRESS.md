# Progress Tracker — Scanner app

**Current phase:** S1–S5 built 🧪 (803 Jest tests green, typecheck + lint clean). **Review point M1 reached — owner: run `npx expo start`, open Expo Go, sign in with the mock accounts, open Profile → Dev panel / Component gallery. Detailed phase reports for S2–S5 were not written (usage limit): see commits and DECISIONS SD-023…SD-033.**
**Mode: build-ahead** (`AGENTS.md` §5.3) — code and headless tests now, no device. Phases end **🧪**, never ✅; everything needing a phone goes to `docs/DEVICE_VERIFICATION.md`.
**Last updated:** 2026-10-04

Agents update this file in every loop iteration (`AGENTS.md` §5.2). Phase definitions: `docs/PHASES.md`.

## Phases

| Phase | Name | Status | Notes |
|---|---|---|---|
| S0 | Setup & agent memory | ✅ | Skills copied to `.claude/skills/`; `AGENTS.md`, `CLAUDE.md`, `docs/agent/*`; `../SYSTEM.md` updated; **brand fonts + `.env.example` in place** |
| S1 | Clear the boilerplate | 🧪 | Built 2026-10-04 — typecheck + lint green, Android bundle exports, scoped brand search empty (SD-023). Deviations: SD-024 (delete, not restyle). Device rows D-58…D-64 |
| S2 | Foundation & toolchain | 🧪 | Needs a **physical Android phone** with Expo Go (a simulator has no usable camera). `eas.json` is written here; the build itself waits for S10 |
| S3 | Auth & activation | 🧪 | |
| S4 | Design system in code | 🧪 | Specified in `DESIGN_SYSTEM.md`; this phase implements it. `VerdictCard` last and signed off outdoors |
| S5 | Mock data & contract | 🧪 | Includes the **dev clock panel** (SMK-03). **Review point M1** |
| S6 | Home — the active meeting | 🧪 | |
| S7 | Scan — the door | 🧪 | Independent review of the verdict order + idempotency |
| S8 | Students, student sheet & profile | 🧪 | **Review point M2** — the door works end to end |
| S9 | Offline queue (Should) | 🧪 | Droppable; must never imply an admission |
| S10 | QA, accessibility & hardening | 🧪 | Two physical devices, one low-end |
| S11 | Real API switch | ⬜ | ⛔ Blocked on the backend (SD-DEP-01/02) and the Dashboard's activation codes (SD-DEP-03) |
| S12 | Final review & hand-off | ⬜ | |

Legend: ⬜ not started · 🔄 in progress · 🧪 built, not device-verified · ✅ done (device-verified) · ⚠️ done with notes · ⛔ blocked

## Handoff — where to continue (end of S5, review point M1)

**State:** S1–S5 are built 🧪 (not device-verified). `npm run typecheck`, `npm run lint` and `npm test` (803 tests) pass; a production `expo export` contains no mock, fixtures, dev panel or gallery. Local git repo, branch `chore/clear-boilerplate`, one commit per phase. Nothing pushed.

**What the owner does at M1 (≈10 minutes):** `cp .env.example .env` (mocking on), `npx expo start`, open in Expo Go on a physical Android phone. Sign in `01000000001` / `scanner-demo`; activate `01000000002` + `K7P2QX9M` (the mock clock is the real one, so use a fresh reset if the code looks expired — the code expires 11 Oct 2026). Profile tab → **Dev panel** (clock presets, two doors, offline/500, fixtures that render the real verdict card) and **Component gallery**. Work through `docs/DEVICE_VERIFICATION.md` rows D-58…D-76 as far as wanted; D-13 (verdict card outdoors) matters most.

**Next (after M1, unless the owner asks for changes):** S6 Home → S7 Scan (plan mode; independent review of verdict order + idempotency) → S8 Students & profile (M2) → S9 queue. The building blocks are ready: `features/checkin/api.ts` (hooks, tags, polling constants, 4 s check-in timeout), `features/scan/verdictCopy.ts`, `WindowGauge`/`Tally`/`TitleBlock`/`VerdictCard`/`Viewfinder`/`ScanControls`/sheets/toast, `domain/verdict.ts` + `window.ts` + `attendance.ts`. Still to write for the scan flow: camera permission states, repeat-scan suppression, haptics/sound (`expo-audio`, `expo-keep-awake` not yet installed).

**Rules that bit during S1–S5:** RNTL 14 is async (`await render/fireEvent/unmount`); `onQueryStarted` must try/catch `queryFulfilled`; `it.each` rows must match the callback's arity; Jest needs `immer`/`query-string` in `transformIgnorePatterns`; never read the device clock outside `serverClock`/mock; never edit `.env*` (permission-blocked).

**Open items / assumptions to carry:** SD-033 (WRONG_SESSION vs NO_MEETING_TODAY 7-day rule; contract additions for the backend), placeholder centre phone and app icon, `babel.config.js` lacks `nativewind/babel` (D-66 — verify styles apply on a device), Hermes `Intl` untested (time is computed instead), a few harmless "Jest environment torn down" warnings from RTK timers in `sac01.test.tsx`.

## Screen briefs

*(written per phase, before implementation — `agent/design.md` §2. The two auth briefs below are pre-written because S3 comes before the design phase.)*

**Sign in.** Question: "Can I get in?" User: an assistant, standing, one hand, Arabic. Primary action: *تسجيل الدخول*. Hierarchy: brand mark → app name + centre name → phone (with `+20` prefix, numeric keypad) → password (show/hide) → error → button → "first time? activate" → "forgot password?" → "accounts are issued by the centre" + call action. States: field errors on blur, wrong credentials (one generic message), rate-limited (429 with the wait), network error, session-expired and signed-out notices, inactive account. Thumb reach: button in the bottom third. Covers SCN-AUTH-01, 03, 07, 09, 10, 13; SAC-01.

**Activate.** Question: "I was given a code — let me in." Primary action: *متابعة*. Hierarchy: back → title + one line of purpose → phone → 8-cell code input (paste-aware) → remaining attempts → button. Then *set password* with the rules visible **before** typing, not after failing. States: wrong code with attempts left, locked (5 attempts / 1 hour), expired code, already-activated account, network error. Covers SCN-AUTH-02, 03; SBR-13; SAC-01.

## Traceability

| Requirement | Route | Component(s) | Endpoint(s) | States verified | Tests | Status |
|---|---|---|---|---|---|---|
| — | — | — | — | — | — | Nothing implemented yet; rows are added per phase |

## Phase reports

### Phases S0–S4 — Setup, clean-up plan, research, requirements, design system: ✅ complete (awaiting product-owner review)

**Delivered**
- **S0:** `AGENTS.md`, `CLAUDE.md`, `docs/agent/{engineering,design,quality,claude-lessons}.md` adapted for React Native/Expo; six skills copied into `.claude/skills/` including `mobile-app-ui-design`, which the Dashboard reserved for this app at its phase D0; `../SYSTEM.md` updated so the Scanner app is no longer "future".
- **S1 (planned, not executed):** `docs/BOILERPLATE_AUDIT.md` — a file-by-file verdict on the product owner's starter, 12 fixes it needs regardless of design (notably B-01: `authSlice` is never registered in the store; B-02: tokens in AsyncStorage), the exact styling kill-list, the dependency list, and the target structure.
- **S2 (research):** `docs/MARKET_RESEARCH.md` — Eventbrite Organizer, Luma's check-in-staff role, InEvent, offline-QR engineering practice, Scandit usability guidance, Egyptian centre systems; six platform constraints that changed the specification (`expo-camera` is bundled in Expo Go so scanning is developable there, while native config and honest performance need a build; iOS is QR-only; one camera preview at a time; SecureStore's ~2048-byte limit; device clocks are spoofable; RN cannot load woff2); gaps SG1–SG14 decided.
- **S3 (requirements):** `docs/SRS.md` — 13 sections, ~110 requirements, the **verdict decision table (§7.4)**, 15 business rules, data additions SDR-01…06, the full `/assistant/*` + `/checkin/*` contract, the mock-transport spec, SAC-01…14. `docs/PRD.md` — goals, three personas, SUS-01…25, P0/P1/P2, five milestones, MP1–MP8.
- **S4 (design):** `docs/DESIGN_SYSTEM.md` — "Drawing Sheet · Door": the platform palette plus four dark scan tokens, the brand type pair as TTF, 25 components, ASCII compositions for every screen in Arabic, the five designed states, and a 13-row anti-default review table.
- **Plan:** `docs/PHASES.md` — S0–S12 with deliverables, requirement IDs and exit criteria; the nine-step loop; the S1 clean-up order; the S4 component build order; the mock and testing strategy; eight risks with their mitigation.

**Verified:** documents cross-checked against the Website SRS (FR-INT-01…05, FR-TKT-02, BR-01…20, DR-01…19) and the Dashboard SRS (DSH-ASS-*, DSH-ATT-*, DBR-01/13/14, DR-16a/21/22). Every platform requirement that mentions the Scanner app is traced in SRS §12. No code touched.

**API contract:** **nine endpoints and four reason codes are additions** the Website backend must implement (SRS §7.6): `/assistant/auth/{activate,set-password,login,refresh,logout,logout-all}`, `/assistant/me{,/password,/avatar}`, `/checkin/{active,roster,manual,undo,sync}`, and `WRONG_SESSION`, `WINDOW_CLOSED`, `ASSISTANT_INACTIVE`, `DEVICE_REVOKED`. Schema additions SDR-01…06. Dashboard side: activation codes + device revocation (DSH-ASS-05).

**Decisions:** SD-001…SD-020. The three that most shape the product: the unit of work is a **meeting** (SD-001); the scan window is **server-decided** (SD-004); offline scanning is **blocked in V1** because verifying a signature on the device would mean shipping the HMAC secret (SD-009).

**Known issues / deferred**
- Eight open questions for the client (SRS §11.3), each with a working default. SQ-02 (is 60/30 the right window?), SQ-05 (Android only for V1?) and SQ-08 (is the offline queue wanted?) are the ones worth asking before S6.
- No physical Android phone in hand — that is what S2 actually needs. No Expo account or EAS project either, but those are first needed in S10.
- **Correction, 2026-10-04 (SD-022):** an earlier draft of these documents asserted that `expo-camera` cannot run in Expo Go and made an EAS dev build a hard gate before S6. That was wrong — the SDK 54 camera reference carries an "Included in Expo Go" badge. Every document has been corrected; if you find the old claim anywhere, it is stale.
- The six brand TTF font files still have to be obtained (SD-DEP-05).

**Next:** S1, step 1 — branch `chore/clear-boilerplate` and rebrand `app.json`.

**🎓 Claude ecosystem lesson — Choosing a model per job, and writing the hand-off that makes it work**
- **Concept:** context is a budget. A long planning session that holds three apps' documents in view is Opus work; a phase of implementation that needs one SRS section and one folder is Sonnet work. What makes the second possible is not the model — it is a hand-off file precise enough that a fresh session starts productive.
- **How we used it here:** this documentation set was written in one long session with the Website and Dashboard docs open; the implementation is planned for Sonnet, one phase per session. That is why `PROGRESS.md` carries a numbered next-step list rather than a status summary, why `PHASES.md` §4 spells out the loop step by step, and why `CLAUDE.md` tells the agent to read **one** SRS section rather than the document.
- **Why it matters:** the expensive part of agentic coding is re-deriving context. A good hand-off file is the cheapest performance optimisation available, and it is also what lets you drop to a smaller model without losing quality.
- **Try it yourself:** open this folder in Claude Code with Sonnet and type `/model` to confirm, then just say "continue". It should read `PROGRESS.md`, announce S1 step 1, and start — without asking you what the project is.
- **Docs:** https://code.claude.com/docs/en/memory · https://code.claude.com/docs/en/model-config

### Phases S1–S5 — build-ahead: foundation, auth, design system, mock contract: 🧪 built, not device-verified

**Delivered.** S1: boilerplate cleared (SD-023/024/025), app rebranded, fonts + tokens, store/tokenStore/apiClient fixed (B-01…B-12 except B-12's build). S2: Jest + ESLint rules (no raw hex, no left/right, no device clock, no console), i18n with six Arabic plural forms, server clock, mock transport, offline banner, error boundary, `eas.json`. S3: sign in, activation, first password, cold-start restore, single-flight refresh, session-end reasons, sign-out; SAC-01 and SAC-10 pass headlessly. S4: Button, IconButton, Field, Input, CodeInput, Badge, Chip, Card, TitleBlock, Avatar, ListRow, EmptyState, ScreenHeader, Skeleton, Tally, BottomSheet, ConfirmSheet, Toast, WindowGauge, VerdictCard, Viewfinder, ScanControls, dev gallery. S5: full SRS §7.3 mock over a deterministic seed with HMAC-signed tickets, `decideVerdict` (SRS §7.4 order, 135 tests), Cairo time, attendance rules, RTK Query check-in endpoints, verdict copy, strict Zod contract schemas + contract tests, dev clock panel.

**Verified (headless):** typecheck, lint, 803 Jest tests, production bundle excludes mock/dev code. **Not verified:** everything in `DEVICE_VERIFICATION.md` (D-58…D-76 added).

**Needs a human eye.** The verdict card's solid-colour look in daylight and the "لم يُسجَّل" wording; first-launch RTL reload on an English-system phone; whether NativeWind classes apply at all in Expo Go (D-66); keyboard behaviour of the auth screens on a 360 px phone.

**API contract:** additions listed in SD-032/SD-033 (nine endpoints + four reason codes from SRS §7.6, plus `PHONE_TAKEN`, machine-token `fields`, `retryAfterSeconds`/`attemptsRemaining`, undo error tokens) must be carried to the Website backend; the Zod schemas in `src/services/contract/schemas.ts` are the proposal.

**Deviations:** Khuta components deleted rather than restyled (SD-024); base components built before the S3 screens; tests use real mock transport rather than per-test fakes.

**🎓 Claude ecosystem lesson — Plan mode as a deletion gate, and tests as the only reviewer**
- **Concept:** plan mode makes Claude read and propose before it may change anything; you approve the plan, not each edit.
- **How we used it here:** S1 deletes half the repo, so the run started in plan mode. The plan caught three things the docs missed: the folder wasn't a git repo, the "brand search returns nothing" check can never pass literally, and the plugins needed packages installed first.
- **Why it matters:** unattended runs have no human watching, so the approved plan plus a green test suite are the only guardrails. Several real bugs were caught only because the tests were strict (a seed phone with 10 digits, an unhandled promise rejection in `onQueryStarted`, a leaked `expo-localization` plugin).
- **Try it yourself:** ask for a risky refactor, press Shift+Tab to enter plan mode, and read the plan before approving.
- **Docs:** https://code.claude.com/docs/en/common-workflows

### Phase S6 — Home: 🧪 built, not device-verified
Home (`features/home/HomeScreen.tsx`): active meeting from `GET /checkin/active` (30 s polling, pull-to-refresh), TitleBlock, WindowGauge (one server-time tick), Tally, Start scanning (enabled only in an open window), door picker (`domain/door.ts`, session slice, toast when the chosen door closes), window-not-open / next-meeting / nothing-scheduled / error / skeleton states, dev-panel long-press. Scan is a placeholder tab. **Not built yet:** recent scans (needs S7 data), "Open the students list" action (needs S8's tab). Tests: `door.test.ts`, `HomeScreen.test.tsx` against the mock at each clock preset. Device rows: D-18…D-22 apply.

### Phase S7 — Scan: 🧪 built, not device-verified
Pure scan state machine (`scanMachine.ts`: 3 s sliding repeat window, one request per read, on-device shape check, retry reuses `clientScanId`, stale answers dropped), `useScanner` (4 s timeout path, haptics, recent scans, retry bound to the original meeting), `ScanScreen` (camera gated on focus + open window + permission + foreground + online; permission/closed/offline/choose-door states; viewfinder, controls, verdict card, hint, keep-awake), Home recent-scans list. 875 tests green. **Independent review** by a fresh agent found 4 real defects, all fixed (SD-034). Camera, haptics feel, real QR reads: D-23…D-34, D-77…D-80.

### Phase S8 — Students, student sheet & profile: 🧪 built, not device-verified — **Review point M2**
Students tab (paid roster of the working door, or the next meeting read-only; debounced search that ignores diacritics/hamza and matches reference tails; Not yet / Arrived / All chips with counts; skeletons, empty, no-results, error; 60 s polling; fixed 72 px rows with `getItemLayout`), student sheet (whole-session attendance, Call/WhatsApp, **manual check-in**, **undo for 5 min**, "undo unavailable" reason, already/failed toasts), Profile (identity card, locked name, sign out, **sign out of all devices behind a ConfirmSheet that does not pretend when offline**, personal info = email, change password, language switch with reload notice, help). Bug found by tests: Students stayed on skeletons forever when `GET /checkin/active` failed. 918 tests green. **Not built (D-84):** avatar upload, phone change, unsaved-changes guard, scan sound/haptic/torch/keep-awake settings, copy-reference; roster rows show department + reference but not "n of m meetings" (it is in the sheet).
**M2 for the owner:** run a dry run of a whole door on fake data — dev panel demo state, scan the fixtures, check in S4 manually, undo S11, search, then sign out of all devices.

### Phase S10 — QA & hardening: 🧪 headless half only
Built: `src/security.test.ts` (17 source-level security/privacy rules), `npm run check:release` (production-bundle audit — it **caught the mock leaking into release**, fixed, SD-035), three Maestro flows, the one-page Arabic assistant guide. 935 tests green. **Not done and not possible here:** EAS builds (needs an Expo account), TalkBack, 130 % font scale, low-end device and thermal run, real-QR timings — D-85…D-89 plus the whole S7 list. S9 (offline queue) deliberately not built; S11 blocked on the backend.

### Phase S9 — Offline queue: 🧪 built, not device-verified
`domain/queue.ts` (cap, expiry, batches, backoff, acknowledge-only removal), `queueStore` (4 fields on disk, re-picked on load), slice + persistence wiring, offline path in the scan machine (Queued card, repeat suppression, queue-full card), `flushQueue` (batches, progress saved per batch, no double-send), `useQueueSync` (auto on reconnect with backoff), Home strip + Send now, sync report screen, sign-out guard. 973 tests green; release check clean. See SD-036 (product-risk note). Device rows D-90…D-94.
