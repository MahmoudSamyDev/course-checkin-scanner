# CLAUDE.md

@AGENTS.md

## Claude Code specifics

- **Model note.** This app is built with **Sonnet** to conserve budget. That means: work **one phase at a time**, re-read `docs/PROGRESS.md` at the start of every session, keep the task list to the current phase's loop steps, and prefer **reading one SRS section** over re-reading the whole document. Don't hold the whole plan in context — `PHASES.md` §4 tells you what the current step is.
- **Skills** (`.claude/skills/`):
  - `mobile-app-ui-design` → **the main design skill for this app.** Reserved for the Scanner app from the start (Dashboard `CLAUDE.md` says so). Read it before S4 and before every screen brief.
  - `frontend-design` → every screen brief and UI implementation.
  - `ui-ux-pro-max`, `design-system`, `ui-styling`, `brand` → design phases. Example: `python3 .claude/skills/ui-ux-pro-max/scripts/search.py "barcode scanner feedback" --domain ux`.
  - **Filter every skill suggestion through `docs/DESIGN_SYSTEM.md` §2.** Dark-tech, glassmorphism, neon scanner chrome and laser-line animations were already considered and rejected — the skill's output is input, not a decision.
- **Library docs drift.** Expo SDK 54 and RN 0.81 are newer than most training data, and the camera API changed names across versions. Before using an API from memory, check `node_modules/expo-camera/build/*.d.ts`, `node_modules/expo-secure-store/build/*.d.ts` and the installed `expo-router` types. In particular: `CameraView` + `useCameraPermissions` + `barcodeScannerSettings={{ barcodeTypes: ["qr"] }}` (not the old `BarCodeScanner` package), and `SecureStore.setItemAsync` with `keychainAccessible`.
- **Device work is not optional, but a build is not needed to start.** `expo-camera` is bundled in Expo Go, so the scan flow is developed with `npx expo start` on a **real Android phone** — not a simulator, which has no usable camera. If you cannot reach a physical phone, say so and stop rather than building the scan flow blind. EAS builds arrive in S10, for the config plugin's Arabic permission copy, the branded icon and splash, honest performance numbers, and installing the app on the assistants' phones.
- **Build-ahead runs.** `AGENTS.md` §5.3 is the operating mode: build and test headlessly, defer everything needing a phone to `docs/DEVICE_VERIFICATION.md`, end each phase **🧪**. Keep `npm test` green — with nobody watching, the tests are the only guardrail. Never mark a phase ✅.
- **Task list:** one task per loop step of the current phase (`AGENTS.md` §5.2). Never a task list that spans phases.
- **Plan mode:** for S1 (the clean-up order matters), for any change to the API contract or auth, and before the scan flow in S7.
- **Independent review:** for **S7** (the verdict order and idempotency) and **S12**, run a separate review subagent that has not seen the implementation; give it the SRS IDs (§7.4, SBR-05…07) and ask it to find the case the implementation gets wrong.
- **Visual checks:** screenshots from the device (`adb exec-out screencap -p > shot.png`) at 360 / 390 / 412 px equivalents, in Arabic and English, and at 130 % font scale. **Look at the images** before marking UI work done. The `VerdictCard` is additionally checked outdoors in daylight (`DESIGN_SYSTEM.md` §10.6).
- **The dev clock panel** (SMK-03) is how you test the window rule without waiting for a real evening. Build it in S5 and use it in every later phase.

## Learning mode (the product owner is learning the Claude ecosystem)

Same as the Website and Dashboard (`../Website/CLAUDE.md`, `../Dashboard/CLAUDE.md`): use the feature planned for the phase in `docs/agent/claude-lessons.md` where it genuinely helps, and end every phase report with a **"🎓 Claude ecosystem lesson"** block (≤ 15 lines: Concept · How we used it here · Why it matters · Try it yourself · Docs). Verify facts against https://code.claude.com/docs (index: https://code.claude.com/docs/llms.txt) before teaching.
