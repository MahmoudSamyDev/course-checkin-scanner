# Runbook — what to type

Operator's cheat sheet for running the build. Flags verified against the Claude Code CLI reference, October 2026.

---

## 0. Once, before the first session

**Install Git for Windows first if you haven't.** This is not optional cosmetics: without it, Claude Code's Bash tool is unavailable and it falls back to the PowerShell tool. Most shell idioms in this documentation set — and most of what an agent reaches for by habit — assume a POSIX shell. Check:

```powershell
git --version
```

Nothing back → install from https://git-scm.com/downloads/win, then reopen the terminal. If Claude Code still can't find Git Bash, point it at the binary in `~/.claude/settings.json`:

```json
{ "env": { "CLAUDE_CODE_GIT_BASH_PATH": "C:\\Program Files\\Git\\bin\\bash.exe" } }
```

Then, in PowerShell:

```powershell
cd "D:\New courses website\Assistant mobile application"
npm install
Copy-Item .env.example .env
claude doctor
```

(cmd: `copy .env.example .env`. Git Bash: `cp .env.example .env`.)

`claude doctor` is worth the ten seconds — it validates `.claude/settings.json` and reports install health before you start a long run. `.env` matters because `src/configs/env.ts` throws at import without it and the app is a white screen (B-11); the shipped defaults are already right for build-ahead (`EXPO_PUBLIC_API_MOCKING=true`).

---

## 1. Start the build session

```bash
claude --model sonnet --permission-mode auto --effort high -n scanner-build
```

| Flag | Why |
|---|---|
| `--model sonnet` | What `CLAUDE.md` is written for |
| `--permission-mode auto` | Stops prompting for safe operations. **Must be a flag or user settings** — `permissions.defaultMode: auto` is ignored in project settings files |
| `--effort high` | These phases are architecture-heavy; worth it on Sonnet |
| `-n scanner-build` | Names the session so `claude --resume scanner-build` finds it later |

`.claude/settings.json` already allows `npm run *`, `npx expo install *`, `git commit`, `adb *` and denies `.env`, `git push` and edits to the SRS/PRD. `auto` still prompts on anything its classifier dislikes, so a long run can stop — check back rather than assuming it finished.

## 2. The first message

```
Read docs/PROGRESS.md and AGENTS.md, then continue.

Build-ahead mode (AGENTS.md §5.3): no device, no device testing, and no unit tests
(SD-040) — run typecheck, lint and check:release. Append deferred checks to
docs/DEVICE_VERIFICATION.md and end each phase 🧪, never ✅.

Run S1 through S5, then stop and tell me to look at it. Use plan mode for S1 before
deleting anything.
```

That is the whole brief. Everything else it needs is in the repo.

## 3. While it runs

| What you see | What to do |
|---|---|
| It asks a question from `AGENTS.md` §5.4 (a secret, an account, a real conflict) | Answer it — those are the stop conditions, and they're deliberate |
| A permission prompt `auto` didn't cover | Approve it, and consider adding the rule to `.claude/settings.json` |
| It wants to upgrade a package | **No.** Versions are pinned (SC-01). Tell it to work with the pinned version |
| It wants to install a UI kit, a second data library, or `react-native-vision-camera` | **No** — `AGENTS.md` §6. Ask it to justify in `DECISIONS.md` first, which usually ends the idea |
| It marks a phase ✅ | Correct it to 🧪. ✅ means *you* saw it on a phone |
| Context fills up / it compacts / it slows | `/clear`, then "Read docs/PROGRESS.md and continue." The hand-off file is built for exactly this and loses nothing |

## 4. At the S5 checkpoint

Ten minutes, informal — not the formal pass:

```bash
npx expo start
```

Open it in **Expo Go on a physical Android phone** (a simulator has no usable camera). Sign in with `01000000001` / `scanner-demo`. You're looking for one thing only: **does the component layer look right?** Type, spacing, Arabic RTL, the buttons, the bottom sheet. If the foundation is wrong, four more phases will inherit it — that is the entire reason this checkpoint exists.

Then:

```bash
claude --resume scanner-build
```

> "Looks right. Continue with S6 through S9, same mode."

or hand it what you saw and let it fix S4 first.

## 5. Resuming any time

```bash
claude --resume scanner-build      # by name
claude -c                          # most recent in this directory
```

Then just: **"Read docs/PROGRESS.md and continue."**

## 6. The test session, later

A **separate** session, so the tester isn't the author:

```bash
claude --model sonnet -n scanner-verify
```

> "Device verification pass. Read docs/DEVICE_VERIFICATION.md. I have a physical
> Android phone with Expo Go. Walk me through it in order, starting with the ⛔ items.
> Record each result in the file, and log every defect in the Defects table with the
> D-id and the requirement it breaks."

Work the ⛔ rows first — those are release blockers. **D-13 (the verdict card outdoors in daylight)** and **D-23/D-24 (real QR codes, measured timing)** are the ones that decide whether this product works at a door.

Then a third session to fix what the pass found, and only then do the phases become ✅.

## 7. Windows notes

- **Git for Windows decides which shell the agent gets** (§0). With it, Bash; without it, PowerShell — and the brand-search exit check for S1 is written both ways in `BOILERPLATE_AUDIT.md` §4 for that reason.
- **Quote the path.** `"D:\New courses website\Assistant mobile application"` has spaces in it; an unquoted `cd` fails.
- **`adb` is only on PATH if you've installed Android Studio or the platform tools.** `.claude/settings.json` pre-approves `adb *`, but build-ahead mode never needs it — only the device-verification pass does.
- **Line endings.** Git may normalise to CRLF on checkout. If a shell script or a config file behaves oddly, check `.gitattributes` before blaming the code.
- `npx expo start` wants the firewall to allow Node on the local network, or your phone won't reach the dev server. Accept the prompt the first time.

## 8. Things that will waste your time if you forget them

- A **simulator is useless here** — no camera. Physical Android phone, always.
- An **EAS build is not needed until S10** (SD-022). If the agent asks for one earlier, point it at that decision.
- **Deleting is permanent** in the connected folder — no Trash. S1 deletes about twenty files; that's why plan mode is in the first message.
- Don't let it touch `../Website/` or `../Dashboard/`. `AGENTS.md` §6 forbids it, but say so if you see it drifting.
- `_to_delete/` at the repo root is scratch from the documentation session — delete it whenever.
