# Attendance Gate — Assistant Scanner app · بوابة الحضور

The door, as an app. Centre assistants admit students to a course meeting by scanning the QR code on their ticket — inside the meeting's time window, and nothing else.

App 3 of 3 in the Engineer Course Platform (`../SYSTEM.md`): **Website** (public, owns the backend) · **Dashboard** (the owner's office) · **Scanner app** (this folder).

## Status

**Specified, not yet built.** Phases S0–S4 are complete (documentation, research, design system, plan). The code in this repository is still the product owner's unmodified Expo boilerplate — the next phase, **S1**, clears it. See `docs/PROGRESS.md` for the numbered next steps.

## Read these first

| File | What it is |
|---|---|
| `docs/RUNBOOK.md` | **Operator's cheat sheet — what to type to run the build** |
| `AGENTS.md` | The operating manual — read every session |
| `docs/PROGRESS.md` | Current phase and the exact next steps |
| `docs/BOILERPLATE_AUDIT.md` | What is in this repository, and what happens to every file |
| `docs/SRS.md` | Behaviour. **§7.4, the verdict decision table, is the heart of the product** |
| `docs/PHASES.md` | S0–S12, with the loop and the clean-up order |
| `docs/DESIGN_SYSTEM.md` | "Drawing Sheet · Door" — tokens, components, every screen drawn |
| `docs/DECISIONS.md` | SD-001…SD-020 — read before questioning a design choice |

Also: `docs/PRD.md` (scope and priorities), `docs/MARKET_RESEARCH.md` (why the product is shaped this way), `docs/DUMMY_DATA.md` (the mock seed and all Arabic copy), `docs/agent/` (per-phase engineering, design and quality standards).

## Stack

Expo SDK 54 · React Native 0.81.5 · React 19.1 · expo-router 6 · NativeWind 4.1 + Tailwind 3.4 · Redux Toolkit + RTK Query over axios · TypeScript strict · expo-camera · expo-secure-store.

**Versions are pinned deliberately** by the product owner for package compatibility and reliable builds. Do not upgrade; add packages with `npx expo install`.

Tailwind is at **3.4** here, not v4 like the Website and Dashboard, because NativeWind 4.1 requires it. The design tokens are shared by *value*, not by file.

## Running it

```bash
npm install
cp .env.example .env        # required — env.ts throws at import without it
npx expo start
```

The brand fonts are already in `assets/fonts/brand/` (six static TTFs + licences + a README on why their internal names were rewritten). Don't replace them with woff2 from the Website: React Native can't load woff2, and those files are subset by script.

### Use a real phone, not a simulator

`expo-camera` is bundled in Expo Go, so **scanning works in Expo Go** — `npx expo start`, scan the QR with Expo Go on an Android phone, and the whole door flow is developable. A simulator has no usable camera, so a physical phone is the requirement, not a build.

### When you do need an EAS build

From **phase S10**, for four things Expo Go cannot give you:

1. The Arabic camera-permission string from the `expo-camera` config plugin — in Expo Go, iOS shows Expo's own generic prompt instead.
2. The branded icon, splash and `kmscanner://` scheme — all applied at native build time.
3. Honest performance numbers. Expo Go's dev runtime is not a fair basis for the ≤ 1 s scan-to-verdict target or the 30-minute thermal run.
4. Getting the app onto the assistants' phones at all (S11).

```bash
npx eas build --profile preview --platform android
```

`eas.json` is written in S2 so only the build itself is left for S10; an Expo account is never on the critical path before then.

### The backend does not exist yet

The Website's `/api/v1/assistant/*` and `/api/v1/checkin/*` endpoints are specified (SRS §7.3) but not built. Until then the app runs against a mock transport inside the axios client:

```
EXPO_PUBLIC_API_MOCKING=true
```

Mock accounts (mock builds only — see `docs/DUMMY_DATA.md` §2):

| Phone | Credential | What it tests |
|---|---|---|
| `01000000001` | password `scanner-demo` | The normal signed-in assistant |
| `01000000002` | activation code `K7P2QX9M` | First-time activation |
| `01000000003` | password `scanner-demo` | A deactivated account → signed out |

A **dev clock panel** (long-press the Home title in a dev build) moves the mock clock so any scan-window state — and the two-doors-open case — can be reproduced in seconds instead of waiting for a real course evening.

## Scripts

| Command | What it does |
|---|---|
| `npm start` | Expo dev server |
| `npm run android` / `ios` | Build and run natively |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint (includes: no raw hex, no `left`/`right` in layout, no `Date.now()` outside `serverClock`) |
| `npm test` | Jest unit + component tests against the mock |

## Building it unattended

The plan runs in two passes (`docs/PHASES.md` §3.1): **build-ahead** with no phone, then **device verification** in a separate session against `docs/DEVICE_VERIFICATION.md` (57 enumerated checks). In pass 1 the agent still writes and runs the Jest tests — they are headless and they are the only guardrail when nobody is watching — but skips everything needing eyes, a camera or a stopwatch, and ends each phase **🧪 built, not device-verified** rather than ✅.

`.claude/settings.json` pre-approves the commands a build needs (`npm run *`, `npx expo install *`, `git commit`, `adb *`) and denies the ones it shouldn't touch (`.env`, `git push`, editing the SRS/PRD). For a genuinely hands-off run you also want a permission mode that stops prompting:

```bash
claude --permission-mode auto
```

`permissions.defaultMode` set to `auto` or `bypassPermissions` is **ignored** in project and local settings files — it only takes effect from your user settings (`~/.claude/settings.json`) or from that flag. Note also that `auto` still prompts for anything its classifier considers unsafe, so a long run can still stop; check back rather than assuming it ran to completion.

## The rules that are not negotiable

- The **server** decides whether a ticket is valid and whether the scan window is open. The app explains the decision; it never makes one.
- The ticket HMAC secret never leaves the server, so a QR code can never be verified on the device.
- Tokens live in `expo-secure-store`. **No student data is ever written to device storage**, including the offline queue.
- An assistant never sees an email address or any monetary amount, anywhere in this app.
- No secret in the repository or in an `EXPO_PUBLIC_*` variable — those ship inside the APK.

Full list: `AGENTS.md` §6.
