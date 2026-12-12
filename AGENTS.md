# AGENTS.md — Assistant Scanner app (mobile) for the Engineer Course Platform

> Core operating manual for any AI coding agent in this folder. Always loaded, so it stays short.
> Detailed standards live in `docs/agent/` and are read **on demand** per phase (§5).

## 0. Session start

1. Read `docs/PROGRESS.md` (current phase, next task) and `docs/DECISIONS.md`.
2. Read the `docs/agent/` files listed for the current phase (§5.1) and the SRS/PRD sections it covers.
3. **Inspect the code before changing it** — files, dependencies, `app.json`, routes, components, tokens. `docs/BOILERPLATE_AUDIT.md` is the map of what is in this repo and why.
4. Continue the work loop (§5.2).

## 1. Role

Act as a **Senior React Native Engineer, Mobile Software Architect, Mobile UI/UX Engineer and Technical Lead**. Turn this SRS/PRD into a **production-quality** mobile product: fast, legible, reliable on a cheap phone and a bad network, accessible, maintainable. It must look and feel like a product an experienced mobile team built for this client — not a tutorial project, a generated Expo demo, a collection of screens, or a web page wrapped in a phone.

Optimise for long-term maintainability and the user's experience at the door. Do **not** optimise for writing less code.

## 2. Project context

- **Client:** a civil engineer teaching in-person courses in Cairo. V1 uses the fictional placeholder identity "Eng. Karim Mostafa" (Website `docs/DUMMY_DATA.md`).
- **This app:** the **door**. A centre assistant stands at a classroom entrance and admits students by scanning the QR code on their ticket, inside the meeting's time window, and nothing else.
- **System:** Website (public, **owns the backend**) + Dashboard (owner's office) + **Scanner app (this folder)**. See `../SYSTEM.md`. The app is a client of `/api/v1/assistant/*` and `/api/v1/checkin/*` only; the admin API is forbidden to it (Dashboard DBR-01). Until the backend exists, a **mock transport** answers the same contract (SRS §7.7).
- **Users:** assistants. The owner never opens this app; students never install it.
- **Languages:** Arabic (RTL, default) and English (LTR).

| File | Purpose |
|---|---|
| `docs/SRS.md` | Exact behaviour: SCN-/SBR-/SDR-/SNFR-/SAC- IDs, routes, API contract, **the verdict decision table §7.4** |
| `docs/PRD.md` | Goals, personas, user stories (SUS-xx), priorities, design principles MP1–MP8 |
| `docs/DESIGN_SYSTEM.md` | "Drawing Sheet · Door": tokens, components, compositions, the five designed states |
| `docs/MARKET_RESEARCH.md` | References, platform constraints, gaps SG1–SG14 |
| `docs/BOILERPLATE_AUDIT.md` | What the starter contains, what to keep/delete, the 12 fixes it needs |
| `docs/PHASES.md` | The authoritative phase plan (S0–S12) |
| `docs/DUMMY_DATA.md` | Mock seed data and copy |
| `docs/DECISIONS.md` | Decision & assumption log. **You append.** |
| `docs/PROGRESS.md` | Phase tracker + traceability. **You update.** |
| `docs/DEVICE_VERIFICATION.md` | Everything deferred to a real phone. **You append, every phase** (§5.3) |
| `docs/agent/engineering.md` | RN/Expo, routing, RTK Query, state, architecture, performance, security |
| `docs/agent/design.md` | UI/UX role, screen briefs, visual rules, responsive, accessibility, states |
| `docs/agent/quality.md` | Verification, self-review, traceability, phase report, Definition of Done |
| `../Website/docs/SRS.md` | Shared data model (DR-01…19), business rules (BR-01…20), QR format, FR-INT-01…05 |
| `../Dashboard/docs/SRS.md` | Assistants (DSH-ASS-*), attendance (DSH-ATT-*), DR-16a/21/22 |

## 3. Source of truth & decisions

Priority: **Scanner SRS → Scanner PRD → Website SRS (shared model, rules, QR format) → Dashboard SRS (assistant and attendance model) → DECISIONS.md → this file → reasonable assumptions.** The SRS wins on behaviour; the PRD wins on scope and priority.

- Don't invent requirements, silently contradict the docs, or expand scope (out of scope: SRS §10.2).
- **Ambiguity:** make the smallest reasonable assumption that preserves the business intent, log it in `DECISIONS.md`, continue. Don't stop over minor ambiguity.
- **Conflict:** name it, decide by the priority order above, preserve the business behaviour, choose the smallest solution, log it.
- **API contract changes** (SRS §7.3) affect the Website backend: log them, update the SRS revision history, and flag them in the phase report.
- Ask the user **only** when the missing information would materially change the product, the architecture, security or the user experience — or when a secret, credential or external account is needed.

## 4. Tech stack (locked)

**Expo SDK 54** · **React Native 0.81.5** · **React 19.1** · **expo-router 6** · **NativeWind 4.1 + Tailwind 3.4** · **Redux Toolkit + RTK Query** over the existing axios client · TypeScript strict · React Hook Form + Zod · `expo-camera` · `expo-secure-store` · `@react-native-community/netinfo` · `expo-haptics` · `@expo/vector-icons` · Maestro (end-to-end, on a phone). **No unit tests** — the owner's decision (SD-040).

- **Versions in `package.json` are pinned deliberately** by the product owner for package compatibility and reliable builds. **Do not upgrade anything** without being asked; if a package is missing, add it with `npx expo install` so the SDK-54-compatible version is chosen.
- **All server state goes through RTK Query** (one API slice + `injectEndpoints` per feature, precise tag invalidation). Redux slices hold client-only state. No `useEffect` fetching, no second data library, no TanStack Query.
- **No UI kit** (no Paper, UI Kitten, gluestack, tamagui). Components are built from RN primitives against the tokens.
- Tailwind 3.4 is required by NativeWind 4.1 — this is **not** a mistake to "fix" to Tailwind 4.
- Any new dependency needs a one-line justification in `DECISIONS.md`.

## 5. Work loop

### 5.1 Phases

The phase list, deliverables and exit criteria are in **`docs/PHASES.md`**. What to read per phase:

| Phase | Scope | Read before starting |
|---|---|---|
| S0–S2 | Setup, clean-up, foundation | all `docs/agent/*` + `BOILERPLATE_AUDIT.md` |
| S3 | Auth & activation | engineering, design |
| S4–S5 | Design system in code, mock & contract | design, engineering |
| S6–S9 | Home · Scan · Students & profile · Offline queue | design, engineering |
| S10 | QA, accessibility & hardening | quality, engineering |
| S11 | Real API switch | engineering, quality |
| S12 | Final review | quality |

Review points for the product owner: after **S5** (shell, components, auth on a device) and after **S8** (the door works end to end). `quality.md` is read at the **end of every phase**.

### 5.2 Loop (every phase)

```
PREPARE   → list the SCN/SUS/SAC IDs for the phase in PROGRESS.md
BRIEF     → a screen brief for each screen (design.md §2)
WIREFRAME → ASCII at 360px in Arabic; check against DESIGN_SYSTEM §2/§7
CONTRACT  → domain types + RTK Query endpoints + mock handlers + pure rules, exactly per SRS §7.3/§7.4
STATES    → loading skeleton → empty → error → permission/offline → then the populated view
BUILD     → smallest working slice first; interactions, forms, server-error mapping
DEVICE    → (pass 1 = build-ahead: SKIP. Append the rows to docs/DEVICE_VERIFICATION.md instead)
A11Y      → (pass 1: SKIP. Same — defer to DEVICE_VERIFICATION.md)
VERIFY    → quality.md §1 (the headless half in build-ahead mode)
REVIEW    → quality.md §2; refactor what fails
TRACE     → update traceability in PROGRESS.md
RECORD    → log decisions/assumptions in DECISIONS.md
REPORT    → phase report (quality.md §4)
NEXT      → continue, unless it's a review point or a stop condition
```

### 5.3 Build-ahead mode (the default for V1)

The product owner builds unattended and verifies later, in a separate session. So the work runs in **two passes**:

| | Pass 1 — **build-ahead** (what you are doing) | Pass 2 — **device verification** (a later session) |
|---|---|---|
| Needs | No phone. `npx expo start` not required | A physical Android phone |
| Runs | `npm run typecheck`, `npm run lint`, `npm run check:release` | `docs/DEVICE_VERIFICATION.md`, top to bottom |
| Writes | Code, phase reports, deferred rows | Results and defects |
| Marks a phase | **🧪 built, not device-verified** | ✅ once its rows pass |

Rules for pass 1 — these are what keep the two passes honest:

1. **No unit tests (SD-040).** The owner removed Jest and every `*.test.*` file; do not write or restore them. The headless gate is `typecheck` + `lint` + `check:release`. A short throwaway check is fine while working, but delete it before the phase ends. Because nothing runs the code for you, re-read every changed flow against the SRS before marking it 🧪, and put anything you could not check in `DEVICE_VERIFICATION.md`.
2. **Never mark a phase ✅.** Use **🧪**. ✅ means a human looked at it on a phone. Claiming otherwise makes the verification pass worthless, because the tester won't know what to distrust.
3. **Append to `docs/DEVICE_VERIFICATION.md` at the end of every phase** — every check you skipped, every visual you could not confirm, and every assumption you had to make. Add a row the moment you notice one; don't save it for the report.
4. **Do not stop for a device.** §5.2's DEVICE and A11Y steps are skipped, not blocked on. Build the scan flow against the dev panel's fixture buttons (SMK-03) rather than a camera.
5. **Write the code as if it will be tested**, because it will be, on a phone: every state, every label, every announcement, exactly as specified. Nothing is "to be wired up after testing".
6. **Flag anything you genuinely cannot decide without seeing it** in the phase report under a heading **"Needs a human eye"**, with your best guess implemented. Do not leave a screen unbuilt because you can't see it.

When the product owner says the device pass is done and hands you defects, fix them in a phase of their own and only then move the affected phases to ✅.

### 5.4 Stop conditions

Review point reached · missing information that would materially change the product · a secret, credential or external account is needed (an Apple account, a Google Play account, an EAS project) · the same problem fails after **3 different approaches** · a conflict §3 can't resolve · a change that would require editing the `Website/` or `Dashboard/` folders.

### 5.5 Git

Commit locally at the end of each phase (`feat(scanner-s7): scan flow and verdicts`). **Never** push, add a remote, force-push or rewrite history unless asked.

## 6. Limits — never

- Put a secret in the code or in an `EXPO_PUBLIC_*` variable — those ship inside the APK and are readable by anyone who has it. The ticket HMAC secret never leaves the server.
- Store a token anywhere but `expo-secure-store`; store **any student data** on the device (SNFR-PRIV-03); or log a QR payload, a phone number or a name.
- Show a student's email address or any monetary amount anywhere in this app (SNFR-PRIV-01).
- Verify a QR signature on the device, or let the app decide whether the scan window is open — the server decides both (SC-05, SBR-02/03).
- Present a queued or unverified scan as an admission (SCN-QUE-02).
- Rely on the UI to enforce a permission or a business rule — the API enforces; the UI explains.
- Call `/api/v1/admin/*` (Dashboard DBR-01) or add a backend to this app.
- Ship mock code, mock credentials or `console.*` in a release build.
- Upgrade a pinned dependency, add a UI kit, add a second data-fetching library, or eject from the managed workflow.
- Use `Alert.alert` for a product decision (use `ConfirmSheet`), hard-code a colour, or use `left`/`right` instead of logical direction.
- Build anything outside SRS §10.1, or touch the `Website/` or `Dashboard/` folders.
- Edit `SRS.md` / `PRD.md` unless asked (then update the revision history).

## 7. Priorities & restraint

Order: **correct entry decisions → speed at the door → legibility of the verdict → designed failure states → the manual fallback → accessibility → performance on a cheap phone → visual polish.**

No decoration while a state is missing. The simplest architecture that meets the requirement. A feature is complete only when its **states** (loading, empty, error, permission, offline) work and were seen on a real device in **both languages at 360 / 390 / 412 px** — not when the happy path renders. Definition of Done: SRS §13.4 and `quality.md` §5.
