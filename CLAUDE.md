# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

```bash
cp .env.example .env            # once; without EXPO_PUBLIC_API_URL the app shows StartupError
npx expo start                  # Expo Go on a physical Android phone (-c after changing .env)
npm run typecheck               # tsc --noEmit
npm run lint                    # expo lint — includes the project rules below
npm run format                  # prettier on app/ and src/
npm run check:release           # production Android export, fails if mock/dev strings are in the bundle
```

- The headless gate for every phase is `typecheck` + `lint`, plus `check:release` after touching `src/services/mock`, `src/features/dev`, or anything gated on `__DEV__`.
- **There are no unit tests, by the owner's decision (SD-040).** Do not add Jest or `*.test.*` files back.
- `.env*` is permission-denied for reading and editing (`.claude/settings.json`), as are `git push` and edits to `docs/SRS.md` / `docs/PRD.md`. Ask the owner instead of working around it.
- Maestro flows in `.maestro/` need a dev build on a phone; they are not part of `npm test`.

## Architecture as built

The intended layering is in `docs/agent/engineering.md` §5. What is not obvious from the tree:

**Request path.** Feature hooks (`src/features/*/api.ts`, `api.injectEndpoints`) → the single RTK Query slice `src/store/api.ts` (tags `Me`, `ActiveMeetings`, `Roster`) → `axiosBaseQuery` → the one axios instance in `src/services/apiClient.ts`. The interceptors there own everything cross-cutting: the bearer token from `tokenStore`, `X-Client` headers, feeding `serverTime` from every response into `serverClock`, single-flight token refresh on 401, and ending the session on `ASSISTANT_INACTIVE` / `DEVICE_REVOKED`. A refresh that fails with no response or a 5xx deliberately does **not** end the session. Session end reaches the UI through `setOnSessionEnded`, registered in `app/_layout.tsx`.

**Mock transport.** `src/services/mock` is an axios *adapter* installed inside `apiClient.ts` behind `__DEV__ && EXPO_PUBLIC_API_MOCKING === "true"` (a `require`, so release builds drop the module). `routes.ts` → `handlers/*` → in-memory `db.ts` seeded from `seed/`. Handlers call the same pure functions in `src/domain/` as the app, so a rule is written once. `mockControls` (clock offset, offline, 500, second door, accept-any-QR) is what the dev panel flips. App code never imports the mock except `src/features/dev`.

**Domain rules are pure.** `src/domain/verdict.ts` is the SRS §7.4 decision table (first matching row wins); `window.ts`, `attendance.ts`, `queue.ts`, `cairo.ts` are the same style. Change behaviour there, never in a component.

**Scan flow.** `features/scan/scanMachine.ts` is a pure state machine (`idle → submitting → verdict | unreachable`) that takes time and ids as arguments; it is what stops repeated `onBarcodeScanned` frames from becoming repeated requests. `useScanner.ts` wires it to the mutation, haptics, the `recent` slice and the offline queue, and pins each `clientScanId` to the door it was first sent to. `verdictCopy.ts` maps server codes to what the card says.

**Offline queue.** `queue` slice ↔ `services/queueStore.ts` (AsyncStorage, four fields per entry, no student data), persisted by a store subscription in `app/_layout.tsx`. `features/queue/flush.ts` sends batches and removes an entry only once the server acknowledged it; `useQueueSync` runs from the auth gate.

**Startup and auth gate.** `app/_layout.tsx` shows `StartupError` on a bad env, otherwise holds the splash until `useBootstrap` has the locale and the restored session. `app/(root)/_layout.tsx` is the only auth gate. Route files stay thin and render a screen from `src/features`.

**Time.** `services/serverClock.ts` is the only module that may read the device clock; everything else calls `now()` from it. Time formatting lives in `src/i18n/format.ts`.

**i18n.** `t()` / `tPlural()` read module-level locale state set once by `initLocale()`; changing language persists, flips native direction and reloads the app. `MessageKey` is derived from `messages/ar.ts`, so add a key there first, then in `en.ts`.

**Lint rules that will stop you** (`eslint.config.js`): no raw hex outside `tailwind.config.js` / `src/theme/tokens.ts`; no `Date.now()` / `new Date()` outside `serverClock` and the mock; no `console.*` outside `devLog`; no physical-direction classes or style keys (`ml-`, `left`, `paddingRight`…) in UI files.

## Mock and runtime notes

- The mock starts at the demo moment (Sat 24 Oct 2026, 10:12 Cairo, two doors open), because the seed is a fixed October 2026 world (SD-039). Accept-any-QR is on by default in dev (SD-037).
- Responses are checked at runtime by the lenient schemas in `src/services/contract/runtime.ts` (in each endpoint's `transformResponse`). `src/services/contract/schemas.ts` holds the strict contract, as the proposal for the backend team.
- Cross-tab requests to the Students tab ("find in the list", "open this student") go through `studentsIntent` in the `session` slice.
- `onQueryStarted` must `try/catch` `queryFulfilled`.

## Claude Code specifics

- **Model note.** This app is built with **Sonnet** to conserve budget. That means: work **one phase at a time**, re-read `docs/PROGRESS.md` at the start of every session, keep the task list to the current phase's loop steps, and prefer **reading one SRS section** over re-reading the whole document. Don't hold the whole plan in context — `PHASES.md` §4 tells you what the current step is.
- **Skills** (`.claude/skills/`):
  - `mobile-app-ui-design` → **the main design skill for this app.** Reserved for the Scanner app from the start (Dashboard `CLAUDE.md` says so). Read it before every screen brief.
  - `frontend-design` → every screen brief and UI implementation.
  - `ui-ux-pro-max`, `design-system`, `ui-styling`, `brand` → design phases. Example: `python3 .claude/skills/ui-ux-pro-max/scripts/search.py "barcode scanner feedback" --domain ux`.
  - **Filter every skill suggestion through `docs/DESIGN_SYSTEM.md` §2.** Dark-tech, glassmorphism, neon scanner chrome and laser-line animations were already considered and rejected — the skill's output is input, not a decision.
- **Library docs drift.** Expo SDK 54 and RN 0.81 are newer than most training data, and the camera API changed names across versions. Before using an API from memory, check `node_modules/expo-camera/build/*.d.ts`, `node_modules/expo-secure-store/build/*.d.ts` and the installed `expo-router` types. In particular: `CameraView` + `useCameraPermissions` + `barcodeScannerSettings={{ barcodeTypes: ["qr"] }}` (not the old `BarCodeScanner` package), and `SecureStore.setItemAsync` with `keychainAccessible`.
- **Build-ahead is the operating mode** (`AGENTS.md` §5.3): build and test headlessly, defer everything needing a phone to `docs/DEVICE_VERIFICATION.md`, end each phase **🧪**, never ✅. Do not stop for lack of a phone — drive the scan flow through the dev panel's fixtures. With no unit tests, careful re-reading against the SRS and the device rows are the guardrail.
- **Device pass.** When a phone is available: `npx expo start` in Expo Go on a **real Android phone** (a simulator has no usable camera). EAS builds are only needed from S10, for the config plugin's Arabic permission copy, the branded icon and splash, honest performance numbers, and installing on the assistants' phones.
- **Dev tools** (dev builds only): Profile tab → **Dev panel** (`/dev-panel`: mock clock presets, second door, force offline / 500, fixture scans, reset) and **Component gallery** (`/gallery`). The clock presets are how the window rule is tested without waiting for a real evening. Mock accounts: `docs/MOCK_ACCOUNTS.md`.
- **Task list:** one task per loop step of the current phase (`AGENTS.md` §5.2). Never a task list that spans phases.
- **Plan mode:** for any change to the API contract, auth, or the scan flow / verdict order.
- **Independent review:** for changes to the verdict order or idempotency (S7 scope) and for **S12**, run a separate review subagent that has not seen the implementation; give it the SRS IDs (§7.4, SBR-05…07) and ask it to find the case the implementation gets wrong.
- **Visual checks:** screenshots from the device (`adb exec-out screencap -p > shot.png`) at 360 / 390 / 412 px equivalents, in Arabic and English, and at 130 % font scale. **Look at the images** before marking UI work done. The `VerdictCard` is additionally checked outdoors in daylight (`DESIGN_SYSTEM.md` §10.6).

## Learning mode (the product owner is learning the Claude ecosystem)

Same as the Website and Dashboard (`../Website/CLAUDE.md`, `../Dashboard/CLAUDE.md`): use the feature planned for the phase in `docs/agent/claude-lessons.md` where it genuinely helps, and end every phase report with a **"🎓 Claude ecosystem lesson"** block (≤ 15 lines: Concept · How we used it here · Why it matters · Try it yourself · Docs). Verify facts against https://code.claude.com/docs (index: https://code.claude.com/docs/llms.txt) before teaching.
