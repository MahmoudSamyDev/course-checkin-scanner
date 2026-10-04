# Claude Ecosystem Curriculum — Scanner app

> Continues the Website and Dashboard curricula (`../../Website/docs/agent/claude-lessons.md`, `../../Dashboard/docs/agent/claude-lessons.md`). One lesson per phase, tied to work actually done.
> Verify against https://code.claude.com/docs (index: https://code.claude.com/docs/llms.txt) before teaching. Mark ✅ when taught.

| Phase | Lesson | What to show using this project | Status |
|---|---|---|---|
| S0 | **Choosing a model per job** | Why this app is built with Sonnet while the docs were written with Opus: phase-sized context, one loop step per task, `PROGRESS.md` as the hand-off file between sessions. Cost and latency as design constraints on the workflow itself | ⬜ |
| S1 | **Plan mode for destructive work** | Using plan mode for the boilerplate clean-up, where the *order* of deletions decides whether the app still boots; the plan as the thing reviewed, not the diff | ⬜ |
| S2 | **Settings & permissions for a mobile repo** | `.claude/settings.json`: allow `npx expo *`, `eas *`, `adb *`; deny `.env*`, `android/`, `ios/`; permission modes while running device commands | ⬜ |
| S3 | **Custom slash commands** | A `/verify` skill that runs `quality.md` §1 (typecheck, lint, test, release-build grep) and a `/shot` skill that pulls device screenshots at three widths in both locales | ⬜ |
| S4 | **A project skill for a design system** | How `mobile-app-ui-design` was reserved for this app from the Dashboard's phase D0, and how to filter a skill's suggestions through `DESIGN_SYSTEM.md` §2 instead of accepting them | ⬜ |
| S5 | **Hooks** | A `PostToolUse` hook running `eslint --fix` on edited files; a `PreToolUse` hook blocking edits to `app.json` version fields and `.env*` | ⬜ |
| S6 | **Subagents for a second opinion** | A read-only `window-rule-reviewer` agent given only SRS §5 and asked whether any path lets a scan through outside the window | ⬜ |
| S7 | **Independent review of the critical path** | A fresh subagent that hasn't seen the code reviews the verdict order and idempotency against SRS §7.4 and SBR-05…07 — the pattern the Dashboard used for money actions | ⬜ |
| S8 | **Path-scoped rules** | `.claude/rules/` scoped to `src/features/roster/**` carrying the privacy rules (no email, no amounts, nothing to storage) | ⬜ |
| S9 | **Working with device tooling from a session** | Driving `adb` for install, logs, screenshots and airplane-mode toggling; why the agent must stop rather than build the scan flow without a device | ⬜ |
| S10 | **Headless mode & CI** | `claude -p` in a GitHub Action reviewing a PR against `quality.md`; the release-build grep as a CI gate | ⬜ |
| S11 | **Working across folders** | Changing the check-in contract in the Website backend and this app in one session; `/add-dir`; keeping SRS §7.3 the single source | ⬜ |
| S12 | **Packaging the workflow** | Turning "SRS → PRD → design system → phases → agent files" into a reusable skill or plugin for the next client project — the three-app platform as the worked example | ⬜ |
