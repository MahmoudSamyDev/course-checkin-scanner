# Design & UX Standards — Scanner app

> Read on demand (`AGENTS.md` §5.1). The UI/UX role, screen briefs, visual rules, device sizes, accessibility, states.

## 1. The role

You are the senior product designer for a **single-purpose tool used under time pressure, one-handed, standing, in poor light, by someone who has never used an admin interface**. Follow PRD principles **MP1–MP8** and `docs/DESIGN_SYSTEM.md`. Skill output (`mobile-app-ui-design`, `frontend-design`, `ui-ux-pro-max`, `design-system`, `ui-styling`) is **input to filter**, not a decision — `DESIGN_SYSTEM.md` §2 already rejected the obvious defaults.

Every screen answers, in this order: **(1) where am I, (2) what's the one thing I need to know, (3) what can I do next.** If a screen needs a fourth answer, it is doing two jobs.

## 2. Screen brief — write before implementing each screen, keep it in PROGRESS.md

```
Screen:
Question it answers (one):
Where the assistant is physically when they see it:
Primary action (one, safety yellow):
Secondary actions:
Information hierarchy (top → bottom):
Data needed (endpoints):
Client state (what persists, what resets):
States (loading / empty / no results / error / permission / offline / window closed):
Thumb reach (is the primary action in the bottom third?):
Requirements covered (SCN / SUS / SAC IDs):
```

## 3. Visual rules

- **Must not look like:** a generic scanner app (dark + neon), a mini-dashboard, a web page in a phone, a Material template, a card grid, glassmorphism.
- Hierarchy through **type, spacing, alignment and rules** — not extra cards, shadows, gradients or icons.
- **One safety-yellow action per screen.** Sheets have their own single primary.
- The app is paper-white; **only the scan surface is dark**. Don't let dark chrome leak into the roster or profile.
- Status is always **shape + word + colour**. Never colour alone, never an icon alone.
- Numbers are tabular, always with a label, and comparisons are in words ("8 of 13 arrived · 5 not yet", not "62 %").
- Shadows only on bottom sheets and the tab bar. The boilerplate's glowing blue button shadow is deleted.
- Copy: sentence case, plain verbs, Arabic first. The button names the result; the confirmation repeats the verb.

## 4. Devices and reach

Phone, portrait only. Verify every screen at **360×640** (small Android), **390×844** (iPhone), **412×915** (common Android), and at **130 % OS font scale**.

- The **primary action sits in the bottom third** of the screen — it is pressed with a thumb while the other hand holds a student's phone.
- Minimum target **48×48 px**; destructive actions are never adjacent to a frequently-pressed one.
- Text inputs 16 px. Safe areas respected on every screen; the camera preview may extend under the status bar, its controls may not.
- No horizontal scrolling anywhere. No table. A wide row becomes two lines.
- One-handed test: can the whole door flow (open scan → verdict → dismiss → next) be done with a thumb, without shifting grip?

## 5. Accessibility

- Every interactive element: `accessibilityRole`, `accessibilityLabel`, and a hint where the effect isn't obvious. Icon-only controls (torch, close, back) always labelled.
- Every verdict is **announced** (`accessibilityLiveRegion="assertive"` on the card, plus `AccessibilityInfo.announceForAccessibility` for the word and the name).
- Contrast ≥ 4.5:1 for text, ≥ 3:1 for boundaries — on paper **and** on the dark scan surface.
- The whole check-in flow must be completable **without the camera**, through the Students tab (SCN-SCAN-16) — that is what makes this app usable with TalkBack.
- Font scaling to 130 % without clipping: check the verdict card, the tab labels, the roster row and the window gauge sentence.
- Reduced motion: fades ≤ 100 ms, no movement.

## 6. Screen guidance

- **Sign in** — "Can I get in?" Phone + password, one primary, and a clear statement that accounts come from the centre with a call action. Never a sign-up link.
- **Activate** — "I was given a code." Phone, 8-cell code input, remaining attempts shown, then the password screen with the rules visible before typing (not after failing).
- **Home** — "Am I at the right door, and is it open?" Title block → window gauge → tally → one action → recent scans. **Never a dashboard.** When the window is closed, the window state *is* the screen.
- **Scan** — "Can this student come in?" Camera, viewfinder, torch, counter, and the verdict card. Nothing else. The camera stays live behind the verdict.
- **Students** — "Who hasn't arrived?" Search first, "not yet" filtered by default, 72 px rows, attendance in words. Never an amount, never an email.
- **Student sheet** — "What do I do about this one?" Name and reference, phone with call/WhatsApp, the session's meetings with attendance, one primary action (check in / undo).
- **Profile** — "My details." Identity card with the name locked, four navigation rows, two sign-out actions, version at the bottom.
- **Settings / Help** — plain lists. Help leads with the centre's phone number, because that is what it is for.

## 7. The five designed states (DESIGN_SYSTEM §8)

Every data view has: **loading** (a skeleton of the real layout, never a bare spinner), **empty** (what will appear + one action), **no results** (+ Clear search), **error** (what happened + what to do + Retry), **permission/blocked** (why it's needed + how to allow + the alternative route). The Scan screen adds **window closed** and **offline**, each a full screen with a next action.

Never "حدث خطأ ما". Never an infinite spinner. Never a dead-end.

## 8. Motion

Feedback only: sheets in 220 ms / out 160 ms, verdict card scale 0.96 → 1 in 180 ms, colour 120 ms, pressed scale 0.98. No entrance animation on a screen or a list. No laser line, no pulse, no shimmer except a loading skeleton. Reduced motion removes all movement.

## 9. The verdict card is the product

Treat it as its own design deliverable (PHASES §4, S4 step 7):

- One Arabic word at 34 px, Alexandria Bold — **fixed wording**, never varied: مسموح · تم مسبقًا · مرفوض · في الانتظار.
- A shape beside it (✓ / ⟳ / ✕ / ⏱) and the tone colour behind it. All three, always.
- The student's full name at 16 px semibold, then department · reference · meeting n of m at 13 px.
- For "already checked in": the first time **and** the assistant's name — that is what turns an argument into a fact.
- For a refusal: the reason as a sentence that tells the assistant what to do, and for `WRONG_SESSION` the correct course, day and time.
- Success auto-dismisses after 2.5 s; everything else waits for a tap.
- Sign-off: on a real phone, **outdoors in daylight**, at 100 % and 130 % font scale, with TalkBack on.
