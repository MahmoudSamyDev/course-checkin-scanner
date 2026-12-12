# Progress Tracker — Scanner app

**Current phase:** S1–S10, **F1** (fixes + design continuation) and **F2** (profile, scan settings, beep) built 🧪. **Nothing from the SRS's Must/Should list is left unbuilt except S11** (real API). **Next: the owner's device pass** — collect defects from `DEVICE_VERIFICATION.md` (D-01…D-116) and hand them over in one list. S11 is parked: the owner wants design work against the mock, no real backend yet. **Review points M1 and M2 are still open** — nothing has been checked on a phone (`docs/DEVICE_VERIFICATION.md`, D-01…D-116).
**Mode: build-ahead** (`AGENTS.md` §5.3) — code only, no device, and **no unit tests** (owner's decision, SD-040). Headless gate: `typecheck` + `lint` + `check:release`. Phases end **🧪**, never ✅.
**Last updated:** 2026-12-12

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
| S11 | Real API switch | ⬜ | ⛔ Blocked on the backend (SD-DEP-01/02) and the Dashboard's activation codes (SD-DEP-03); parked by the owner (design-only for now) |
| S12 | Final review & hand-off | ⬜ | |
| F1 | Fixes + design continuation | 🧪 | Unit tests removed (SD-040); 7 bugs fixed (SD-041); SCN-HOME-04/05, SCN-SCAN-11/13, SCN-STU-09 built (SD-042). Device rows D-95…D-107 |
| F2 | Profile, scan settings, beep | 🧪 | Avatar, phone change, unsaved guard, copy reference/diagnostics, scan settings, sounds, modal sign-in gate (SD-043…045). Device rows D-108…D-116 |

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

### Phase F1 — fixes and design continuation: 🧪 built, not device-verified
**Asked by the owner (2026-12-12):** delete all unit tests, fix the bugs found in the review, continue as design only against the mock.

**Delivered.** Unit tests and Jest removed (SD-040). Fixed (SD-041): a haptic on every camera frame while a code stays in view; Home/Students hiding cached data (and the Start button) after one failed poll; the queue's auto-retry stalling after a partial flush; the sync report losing earlier rejections; no runtime check of server responses (new `services/contract/runtime.ts`); the Scan tab saying "closed" before it knew; Arabic digits in roster search; Undo not expiring on screen; the worklets Babel plugin running twice; the mock going stale after October 2026 (it now starts at the demo moment — SD-039). Built (SD-042): "Open the students list" when the window is closed (SCN-HOME-04, SCN-SCAN-13), tappable recent scans that open the student's sheet (SCN-HOME-05), the 4-second hint as a button into a focused search (SCN-SCAN-11), roster refresh on tab focus (SCN-STU-09).

**Verified (headless):** `npm run typecheck`, `npm run lint`, `npm run check:release` (production bundle has no mock, seed, dev panel, request log or `/admin`). The fixes were also run once against the old test suite before it was deleted. **Not verified:** everything in D-95…D-107.

**Needs a human eye.** The hint bar's look on the camera (D-103); the spacing of the ghost "Home" button under the closed-state empty state (D-102); whether RTL works in Expo Go at all (D-107 — Expo's docs say it is disabled there before SDK 58, so the M1 check of the Arabic layout may need a development build).

**Deviations / not built.** The beep (SCN-SCAN-09) needs `expo-audio` and a sound file — a new dependency is the owner's call. D-84's profile items are still open. `(modals)` routes are still outside the auth gate (SD-041).

**🎓 Claude ecosystem lesson — Memory: making an owner's decision stick across sessions**
- **Concept:** Claude Code keeps a per-project memory folder. Short notes there, indexed by `MEMORY.md`, are loaded at the start of later sessions, next to `CLAUDE.md` and `AGENTS.md`.
- **How we used it here:** "no unit tests" contradicts years of habit and this repo's own earlier rules. So it went into three places: a memory note (why, and how to apply it), the decision log (SD-040), and `AGENTS.md`/`CLAUDE.md` themselves. Otherwise a future session following the old text would quietly write the tests again.
- **Why it matters:** an agent follows the instructions it can see. A decision made in chat and never written down is undone the next time someone says "continue".
- **Try it yourself:** run `/memory` in Claude Code to open and edit what it remembers. Or say "remember that …" and check the note it writes.
- **Docs:** https://code.claude.com/docs/en/memory

### Phase F2 — profile, scan settings, beep: 🧪 built, not device-verified
**Asked by the owner (2026-12-12):** build everything F1 left open, then hand over for one device pass.

**Delivered.** **Beep** (SCN-SCAN-09): `expo-audio`, four generated tones, a distinct feedback for each outcome, queued included. **Scan settings** (SCN-PRO-07): sound, haptics, torch at start, keep-awake — saved on the phone and applied on the Scan screen. **Avatar** (SCN-PRO-04): library or camera, square crop, type/size check, spinner, Retry without picking again, Remove. **Phone change** (SCN-PRO-03): current password only when the number changes, `PHONE_TAKEN` on the field. **Unsaved-changes guard** (SCN-PRO-09) on Personal info and Change password. **Copy** the booking reference (SCN-STU-06) and **diagnostics** (SCN-PRO-08). **Modals** now leave for sign-in the moment the session ends.

**Verified (headless):** typecheck, lint, `check:release` (bundles the sounds; no mock or dev code in release). **Not verified:** D-108…D-116.

**API contract:** `DELETE /assistant/me/avatar` is an **addition**; the upload's multipart field is assumed to be `avatar` (SD-043). Agents cannot edit `SRS.md`, so the owner should carry these to SRS §7.3/§7.6.

**Needs a human eye.** The tones at a real door (D-108 — too loud, too quiet, too similar?); the Settings rows with the native switch in RTL (D-109); the photo editor's layout and the picker on iOS (D-111).

**Left for the owner.** `expo install --check` asks for `expo-asset` 12.0.14 (a new SDK 54 patch, not caused by this phase; versions are pinned — SD-044). An upload *percentage* instead of a spinner (SD-043).

**🎓 Claude ecosystem lesson — Permissions as a guardrail you can read**
- **Concept:** `.claude/settings.json` holds `allow` and `deny` rules for tools, e.g. `Read(./.env)` or `Edit(./docs/SRS.md)`. A denied call simply doesn't happen, whatever the prompt says.
- **How we used it here:** this phase changed the API contract (a new `DELETE` endpoint), and normally the SRS revision history would be updated. The deny rule on `SRS.md` stopped that, so the change is logged in DECISIONS and flagged to you instead. Earlier, reading `.env.example` was blocked the same way.
- **Why it matters:** in an unattended run, deny rules are a boundary that doesn't depend on the model remembering a rule. It's the right tool for "only a human edits this".
- **Try it yourself:** open `.claude/settings.json`, add `"Edit(./app.json)"` under `deny`, and ask Claude to change the app name. Watch it get refused, then remove the rule.
- **Docs:** https://code.claude.com/docs/en/settings
