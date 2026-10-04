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
| S6 | Home — the active meeting | ⬜ | |
| S7 | Scan — the door | ⬜ | Independent review of the verdict order + idempotency |
| S8 | Students, student sheet & profile | ⬜ | **Review point M2** — the door works end to end |
| S9 | Offline queue (Should) | ⬜ | Droppable; must never imply an admission |
| S10 | QA, accessibility & hardening | ⬜ | Two physical devices, one low-end |
| S11 | Real API switch | ⬜ | ⛔ Blocked on the backend (SD-DEP-01/02) and the Dashboard's activation codes (SD-DEP-03) |
| S12 | Final review & hand-off | ⬜ | |

Legend: ⬜ not started · 🔄 in progress · 🧪 built, not device-verified · ✅ done (device-verified) · ⚠️ done with notes · ⛔ blocked

## Handoff — where to continue (2026-10-04)

**State:** no application code has been written. The repository is the product owner's Expo boilerplate exactly as delivered, plus this documentation set. Nothing has been deleted, renamed or restyled yet.

Two things that would otherwise have blocked S1 are already done:
- **`assets/fonts/brand/`** — the six brand TTFs (Alexandria 600/700, IBM Plex Sans Arabic 400/500/600/700), both OFL licences, and a README. Static, full-script, with internal names normalised so iOS and Android resolve them identically (SD-021). S1 only wires them into `app.json` and `tailwind.config.js`.
- **`.env.example`** — `EXPO_PUBLIC_API_URL`, `_API_TIMEOUT`, `_API_MOCKING`. Copy it to `.env` before the first `npx expo start`, or `src/configs/env.ts` throws at import and the app is a white screen (B-11).

Still missing and not blocking: the app icon and splash art (S1 step 2 can start from a plain `cyan-deep` title-block mark), and an Expo account + EAS project (first needed in **S10**, not S2).

**Documents in place**

| File | What it is for |
|---|---|
| `AGENTS.md` / `CLAUDE.md` | The operating manual. Read first, every session |
| `docs/BOILERPLATE_AUDIT.md` | The map of this repository: every file keep / restyle / delete, the 12 fixes, the target structure, the dependency list |
| `docs/SRS.md` | Behaviour. **§7.4 (the verdict decision table) is the heart of the product** |
| `docs/PRD.md` | Scope, priorities, personas, MP1–MP8 |
| `docs/DESIGN_SYSTEM.md` | Tokens, components, the five designed states, ASCII compositions for every screen |
| `docs/MARKET_RESEARCH.md` | Why the product is shaped this way; the six platform constraints in §4 |
| `docs/PHASES.md` | S0–S12, the loop, the S1 clean-up order, the S4 component order |
| `docs/DUMMY_DATA.md` | The mock seed and the Arabic copy for every state |
| `docs/DECISIONS.md` | SD-001…SD-022 — read before questioning any design choice |
| `docs/DEVICE_VERIFICATION.md` | The 57 checks deferred to a real phone. **Append to it every phase** |
| `docs/agent/*` | Engineering, design, quality standards; the Claude-ecosystem curriculum |

**S1 — Clear the boilerplate, in order** (full detail in `PHASES.md` §4 and `BOILERPLATE_AUDIT.md`)

1. Branch `chore/clear-boilerplate`; commit after each step below.
2. Rebrand `app.json` **first** — name, slug, scheme, `com.karimmostafa.scanner`, icons, splash; add the `expo-camera` and `expo-secure-store` plugins. Doing this before the first native build keeps the Khuta identifiers out of EAS.
3. Fonts: delete the 13 Rubik/Tajawal files; declare the six already-present TTFs from `assets/fonts/brand/` in the `expo-font` plugin (drop `useFonts`); fix the splash-hide effect. Read `assets/fonts/brand/README.md` first.
4. Tokens: rewrite `tailwind.config.js`, add `src/theme/tokens.ts`, delete `src/configs/customDesign.ts` and the three `@apply` component classes.
5. Delete screens per `BOILERPLATE_AUDIT.md` §2 — sign-up, every OTP screen, the password-reset chain, `SetupProfile`, `accountSure`, `AccountCreationDone`, `DeleteAccountPerminantly`, the notification modal, `RateAppModal`, `DocumentCaptureInput`, `UploadFile`, Khuta images.
6. Rename to the target structure (`src/UI` → `src/components`, `src/api` → `src/services` + `src/features/*/api.ts`); fix `@/*` imports in one pass; typecheck.
7. Fix the store (B-01 — `authSlice` is currently never registered, so `clearUser()` in `app/_layout.tsx` is a silent no-op).
8. One `src/services/tokenStore.ts` over `expo-secure-store`, two keys; rename every `khuta.*` storage key.
9. All request logging behind `__DEV__`; never log a body.
10. Move every surviving Arabic string into `src/i18n/messages/ar.ts` with an `en.ts` counterpart.
11. Exit check: the brand search in `BOILERPLATE_AUDIT.md` §4 returns nothing (it gives both a Git Bash and a PowerShell form — use the one your shell supports), and `npm run typecheck && npm run lint` pass.

**Then:** S2 (toolchain; needs a **physical Android phone** with Expo Go — stop and ask if one isn't reachable) → S3 auth → S4 components → S5 mock → S6–S8 the product. No EAS build is needed until S10.

**Notes for whoever continues**

- The product owner pinned every version in `package.json` for build reliability. **Do not upgrade anything**, and add packages only with `npx expo install`.
- Tailwind 3.4 is correct here (NativeWind 4.1 requires it). It is not a mistake to align with the Website's Tailwind 4.
- `expo-camera` needs a development build. If you find yourself about to build the scan flow without a device, stop — that is a §5.3 stop condition.
- The backend does not exist. Everything before S11 runs on the mock transport, and the mock must match SRS §7.3 exactly.
- Four reason codes and nine endpoints are **additions to the platform contract** (SRS §7.6). They must be carried to the Website backend team and the Dashboard's assistant phase; flag them again in every phase report that touches them.
- Two Dashboard features are prerequisites for real use: "Issue activation code" and device revocation (DSH-ASS-05).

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
