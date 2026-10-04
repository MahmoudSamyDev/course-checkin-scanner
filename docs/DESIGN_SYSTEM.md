# Design System — "Drawing Sheet · Door"

| Item | Value |
|---|---|
| Phase | S4 — Design system |
| Date | 2026-10-04 |
| Inputs | `MARKET_RESEARCH.md` §6 · `PRD.md` §9 (MP1–MP8) · Website `docs/DESIGN_SYSTEM.md` ("Drawing Sheet") · Dashboard `docs/DESIGN_SYSTEM.md` ("Drawing Sheet · Office") · `mobile-app-ui-design`, `frontend-design`, `ui-ux-pro-max` skills |
| Implementation | Tokens in `tailwind.config.js` + typed mirror in `src/theme/tokens.ts`; fonts in `assets/fonts/`; components in `src/components/ui/` and `src/components/scan/` |

---

## 1. Concept

The platform's design language is a **structural drawing**. The Website is the finished sheet a client is shown; the Dashboard is the engineer's working documents. This app is the third thing on a construction site:

> **the door of the site — a gate, a checker, and a stamp.**

| Device from the world | Where | What it carries |
|---|---|---|
| **The gate check** | The verdict card | One stamped word: admitted, already in, refused. Nothing else competes with it |
| **The dimension chain** | The window gauge | A measured line with a marker showing *now* between "opens" and "closes" — the same visual grammar as the Website's dimension chain and the Dashboard's seat bar |
| **The title block** | Home's meeting facts | Course, session code, meeting n of m, room, time — labelled cells divided by rules |
| **The tally** | Arrived / expected | One number, in words: "8 of 13 arrived · 5 not yet" |

**The memorable element:** the **verdict card** — a full-width stamp that fills the lower third of the screen with one Arabic word large enough to read at arm's length. Everything else in the app is deliberately quiet so that card is the only loud thing.

**The one break from the platform:** the scan screen is **dark**. A camera preview inside a white sheet is unusable, and a dark app on a drafting-paper platform is off-brand. So the app is paper-white everywhere and `ink`-dark on the one surface where the camera lives — the same way a drawing sheet has one black-backed photographic detail.

---

## 2. Design plan review (anti-default check)

Run before any screen was built. Each row is a first instinct that was rejected.

| First idea | Problem | Revision |
|---|---|---|
| Dark theme everywhere with neon-green scan accents | The generic "security scanner" app. Off-brand, and the roster is a reading surface that suffers in dark | Paper-white app; dark **only** on the scan surface. Brand palette throughout |
| An animated laser line sweeping the viewfinder | Decoration that costs frames on a mid-range Android and implies the scan is slow | A static viewfinder frame with corner marks. The only motion is the verdict sheet rising |
| A modal dialog per scan with an OK button | Stops the camera, needs a hand, halves throughput | Bottom **sheet** over a live camera; success auto-dismisses in 2.5 s |
| Big rounded cards with icons for KPIs on Home | The SaaS card kit; Home is not a dashboard (MP1) | One title block of labelled cells + one tally line in words |
| Status pills in saturated colours | Colour-only meaning; template chrome | Platform badge: 2 px radius, square marker + text label, tinted background |
| A green tick alone for success | Unreadable at a glance in sunlight; useless to a colour-blind assistant | Shape **+** word **+** colour, always all three (MP2) |
| A floating action button to start scanning | FAB is a Material pattern that fights the tab bar, and the tab *is* the action | One safety-yellow **Start scanning** button in Home's primary slot; the Scan tab is the other route |
| Showing payment status on the roster so the assistant "has context" | The assistant has no business seeing money (MP6, SG4) | Attendance only. No amount, no payment status, no email |
| A segmented "today / all" switch on the roster | Implies there are other sessions to browse. There aren't | One roster: the active meeting's. Filter chips are attendance only |
| Scan statistics per assistant | Gamifies a door; invites gaming | Not built. The count is the meeting's, not a person's |
| A progress ring for arrived/expected | A ring reads as a percentage, and "8 of 13" matters more than "62 %" — the assistant needs the five people, not the ratio | A dimension-chain bar with the literal numbers beside it |
| Uppercase tracked labels | A generated-page tell, and meaningless in Arabic | Sentence case everywhere |

---

## 3. Colour

The platform palette, unchanged, plus a dark scan surface. **No new brand colours.**

### 3.1 Paper surfaces (Home, Students, Profile, auth)

| Token | Hex | Use |
|---|---|---|
| `paper` | `#F3F5F6` | Screen background |
| `sheet` | `#FFFFFF` | Cards, sheets, tab bar, inputs |
| `ink` | `#1A2633` | Titles, body, primary icons |
| `graphite` | `#4A5763` | Secondary text, labels (7.1:1 on paper) |
| `concrete` | `#8996A3` | Decorative lines, disabled icons. **Never text** |
| `line` | `#D3DAE0` | Row rules, dividers, card frames |
| `line-strong` | `#AEB8C2` | Input borders, title-block outer frame, tab-bar top rule |
| `cyan` | `#1C4DB8` | Links, focus ring, selection, active tab, gauge fill |
| `cyan-deep` | `#102A5C` | Brand mark |
| `cyan-wash` | `#E8EEFB` | Selected row, active tab wash, avatar background |
| `safety` | `#F4B400` | **The one primary action per screen.** Ink text on it (9.4:1) |
| `safety-press` | `#DDA300` | Pressed state |
| `overlay` | `rgb(26 38 51 / 0.45)` | Sheet backdrop |

### 3.2 Dark scan surface (Scan screen only)

| Token | Hex | Use |
|---|---|---|
| `scan-bg` | `#0E1620` | Behind and around the camera (darker than `ink` so the preview reads as the brightest thing) |
| `scan-chrome` | `rgb(14 22 32 / 0.72)` | The dimmed surround outside the viewfinder, and the control bar |
| `scan-frame` | `#FFFFFF` | Viewfinder corner marks (2.5 px, 28 px long) |
| `scan-text` | `#E7ECF1` | Instruction and counter text on dark (11.8:1) |
| `scan-muted` | `#9AA7B4` | Secondary text on dark (4.8:1) |
| `safety` | `#F4B400` | Torch-on state and the one action on dark |

### 3.3 Status (never colour alone — always with the square marker and a word)

| Variant | Text | Background on paper | On dark | Meaning in this app |
|---|---|---|---|---|
| success | `#1F6B45` | `#E6F4EC` | `#153D2A` / text `#7FD4A4` | **Admitted** · Arrived · Active |
| warning | `#8A4B00` | `#FFF1DC` | `#4A2A00` / text `#F2BE72` | **Already checked in** · Window closing soon · Queued-and-pending |
| danger | `#A8231B` | `#FCEBEA` | `#4A1210` / text `#F09A94` | **Refused** (every reason code) · Blocked |
| neutral | `#4A5763` | `#EBEFF2` | `#1E2A36` / text `#AEB8C2` | Not yet arrived · Window closed · Queued, not verified |
| info | `#1C4DB8` | `#E8EEFB` | `#132A52` / text `#9CBAF0` | Window opens in… · Read-only roster |

**Rules.** One safety-yellow action per screen. No gradients. No shadow on a resting surface (elevation is for sheets and the tab bar only). Light mode only in V1, but every component reads its colours from tokens, so a dark theme can be added later without touching a component. The status colours are never reused as decoration.

---

## 4. Typography

The platform type pair, as **TTF** (React Native cannot load the Website's woff2 — `BOILERPLATE_AUDIT` §4.3).

| Role | Family | Weights shipped |
|---|---|---|
| Screen titles, the verdict word, numbers | **Alexandria** | SemiBold 600, Bold 700 |
| Everything else | **IBM Plex Sans Arabic** | Regular 400, Medium 500, SemiBold 600, Bold 700 |

Six files total. Loaded once through the `expo-font` config plugin (native side, no JS wait), never through `useFonts` as well.

### Scale

| Token | Size / line height | Weight | Family | Use |
|---|---|---|---|---|
| `verdict` | 34/40 | 700 | Alexandria | The one word on the verdict card |
| `title` | 24/32 | 600 | Alexandria | Screen title (one per screen) |
| `tally` | 28/34, tabular | 600 | Alexandria | Arrived / expected |
| `heading` | 18/26 | 600 | Alexandria | Section and sheet headings |
| `subheading` | 16/24 | 600 | Plex | Student name in a row, card titles |
| `body` | 15/23 (AR 15/25) | 400 | Plex | Default text |
| `input` | 16/24 | 400 | Plex | Every text input (prevents iOS zoom) |
| `label` | 13/18 | 500 | Plex | Field labels, title-block labels, tab labels |
| `caption` | 13/18 | 400 | Plex | Meta text, timestamps, hints |
| `mono-ish` | 15/22, tabular | 500 | Alexandria | Booking references and course codes (`dir="ltr"`) |

**Rules.** Minimum 13 px (Arabic legibility). Sentence case everywhere. No letter-spacing on Arabic. `tabular-nums` on every number, count, time and reference. Latin digits in both locales. References, phone numbers and course codes isolated with `dir="ltr"`. Layouts must survive OS font scaling to 130 % — verified on the verdict card, the tab bar and the roster row.

---

## 5. Space, shape, motion

| Token | Value |
|---|---|
| Spacing | 4 px base: 4, 8, 12, 16, 20, 24, 32, 40, 48 |
| Screen padding | 16 px inline; 12 px above the first element under the header |
| Safe areas | Every screen via `useSafeAreaInsets`. Tab bar: 64 px + bottom inset. The camera draws under the status bar; its controls do not |
| Radius | `xs` 2 px (badges) · `sm` 6 px (buttons, inputs, chips) · `md` 12 px (cards, verdict card) · `lg` 20 px (bottom sheets, top corners only) · `full` (avatar) |
| Borders | 1 px `line` for structure · 1.5 px `line-strong` for inputs and the title-block frame |
| Elevation | Bottom sheets and the tab bar only: `0 -2px 16px rgb(26 38 51 / 0.10)`. Nothing else casts a shadow — the boilerplate's glowing blue button shadow is deleted |
| Control height | **48 px** minimum (Android target guidance; stricter than the web apps' 44). Primary button 56 px. Icon button 48×48 |
| Row height | Roster row 72 px (two lines + badge), list item 56 px |
| Motion | Sheet in 220 ms ease-out (slide + fade), out 160 ms · verdict card scales 0.96 → 1 in 180 ms · colour transitions 120 ms · pressed scale 0.98. **Nothing else animates.** Reduced motion: fades ≤ 100 ms, no movement |
| Haptics | Success `ImpactFeedbackStyle.Light` · already-checked-in two light taps · refused `NotificationFeedbackType.Error` |

---

## 6. Components

Built from React Native primitives — **no UI kit** (PRD MP8). Each lives in `src/components/ui/` unless noted.

| Component | Variants / states | Notes |
|---|---|---|
| **Button** | `primary` (safety, ink text), `secondary` (sheet + ink border), `ghost` (cyan text), `danger` (danger text + border); sizes `lg` 56 / `md` 48; loading (spinner, **label kept**), disabled, pressed | One primary per screen. Labels name the result: "Start scanning", "Check in", "Save changes" |
| **IconButton** | ghost, on-dark; 48×48 | Always an `accessibilityLabel` |
| **Badge** | success / warning / danger / neutral / info; paper and on-dark | 6 px square marker + word. Never the only signal |
| **Field** | label, hint, error, required | Error below the control, `accessibilityLabel` + `accessibilityHint`, red 1.5 px border on invalid |
| **Input** | default, focus, invalid, disabled, prefix (`+20`), password with show/hide | 16 px text, 48 px tall, correct `keyboardType` / `textContentType` / `autoComplete`, `returnKeyType` chains fields |
| **CodeInput** | 8 cells, paste-aware | Rebuilt from the boilerplate's `OtpInput` for activation codes |
| **Card** | plain, framed (title-block style) | No shadow |
| **TitleBlock** | 2–4 labelled cells in one framed grid | Signature. Home's meeting facts |
| **WindowGauge** | `opens-in` / `open` / `closing-soon` / `closed` | Signature. Dimension-chain bar + now-marker + a sentence. Ticks client-side from the server offset |
| **Tally** | default, complete | "8 of 13 arrived · 5 not yet" with a thin bar |
| **BottomSheet** | sizes by content; handle; backdrop; swipe-to-dismiss; `avoidKeyboard` | Built on `Modal` + `react-native-reanimated` (already a dependency). Used for verdicts, the student sheet, the door picker |
| **ConfirmSheet** | neutral / destructive | Names the object and the consequence. Replaces every `Alert.alert` |
| **Toast** | success / error / info | Top, below the safe area, 4 s, swipe to dismiss, `accessibilityLiveRegion="polite"` |
| **Avatar** | photo, initials fallback | Initials on `cyan-wash`, ink text |
| **Chip** | selected / unselected, with count | Roster attendance filters |
| **ListRow** | pressable, with trailing badge or chevron (mirrored in RTL) | Profile navigation, roster rows |
| **Skeleton** | line, block, row | Same dimensions as the real content — no layout shift |
| **EmptyState** | first-use / no-results / error / blocked | Illustration-free: a 32 px line icon, a heading, one sentence, one action |
| **OfflineBanner** | — | Sticky under the header, `warning` tone, states what cannot be done |
| **ScreenHeader** | title, optional back, optional single action | Exactly one `title` per screen |
| **Viewfinder** (scan/) | idle, reading, blocked | Corner marks, dimmed surround, instruction line |
| **VerdictCard** (scan/) | admitted / already / refused / queued / unreachable | Signature. Word + shape + colour + name + context + action |
| **ScanControls** (scan/) | torch on/off, close, counter | On `scan-chrome`, inside the safe area |

Icons: `@expo/vector-icons` (Ionicons, already a dependency) at 1.5–2 px effective stroke; 24 px in controls, 20 px in tabs, 16 px inline; `accessibilityElementsHidden` when decorative; directional icons mirrored in RTL.

---

## 7. Signature compositions

### 7.1 Home — window open

```
┌───────────────────────────────────────┐
│ ⚠ No connection — check-ins can't be  │ ← OfflineBanner (only when offline)
│   recorded                            │
├───────────────────────────────────────┤
│ الرئيسية                    (avatar)  │ ← ScreenHeader
│                                       │
│ ┌───────────────────────────────────┐ │
│ │ ETABS للتحليل والتصميم            │ │ ← TitleBlock
│ │ ETB-2610-A  ·  اللقاء ٢ من ٤      │ │
│ ├─────────────┬──────────────┬──────┤ │
│ │ التاريخ     │ الوقت        │ القاعة│ │
│ │ السبت ٢٤/١٠ │ ١٠:٠٠–٢:٠٠   │ ٢    │ │
│ └─────────────┴─────────────┴───────┘ │
│                                       │
│ المسح مفتوح — يغلق بعد ١ س ٤٢ د        │ ← WindowGauge
│ ├────●──────────────────────────────┤ │   opens ─ now ─ closes
│                                       │
│ ٨ من ١٣ حضروا  ·  ٥ لم يحضروا         │ ← Tally
│ ▬▬▬▬▬▬▬▬▬▬▬▬▬░░░░░░░                  │
│                                       │
│ ┌───────────────────────────────────┐ │
│ │        ابدأ المسح                 │ │ ← Button primary (safety) 56px
│ └───────────────────────────────────┘ │
│                                       │
│ آخر العمليات                          │
│ ١٠:٢١  رنا شريف          ▪ مسموح      │ ← last 10, tappable
│ ١٠:١٩  حبيبة عز الدين     ▪ تم مسبقًا   │
├───────────────────────────────────────┤
│  ⌂ الرئيسية  ▣ المسح•  ☰ الطلاب  ◉ حسابي│ ← tab bar, dot on Scan while open
└───────────────────────────────────────┘
```

### 7.2 Home — window closed, and two doors open

```
window closed                               two doors open
┌─────────────────────────────┐             ┌─────────────────────────────┐
│ ▪ المسح مغلق                │             │ أنت على: ETABS · قاعة ٢     │
│ ├─────────────────────────●─┤             │                    [ تغيير ] │
│ يفتح السبت ٣١ أكتوبر ٩:٠٠ ص  │             └─────────────────────────────┘
│ بعد ٦ أيام و١٨ ساعة          │                       ↓ تغيير
│                             │             ┌─ BottomSheet: أي باب؟ ──────┐
│ [ قائمة الطلاب ]  secondary │             │ ▪ ETABS · قاعة ٢ · مفتوح     │
│                             │             │ ▪ SAFE · قاعة ٣ · مفتوح      │
│ المسح يعمل فقط من ساعة قبل   │             └─────────────────────────────┘
│ بداية اللقاء وحتى نصف ساعة   │
│ بعد نهايته                  │
└─────────────────────────────┘
Scan tab is dimmed; tapping it brings the user here.
```

### 7.3 Scan — the dark surface

```
┌───────────────────────────────────────┐ ← camera fills the screen, under the status bar
│ ✕                        ٨/١٣     ⚡  │ ← ScanControls on scan-chrome (inside safe area)
│                                       │
│          ┌─            ─┐             │
│                                       │   Viewfinder: 4 corner marks,
│                                       │   240×240, surround dimmed 72 %
│                                       │
│          └─            ─┘             │
│                                       │
│        وجّه الكاميرا إلى رمز التذكرة   │ ← instruction, scan-text
│                                       │
│   لا يقرأ؟ ابحث عن الطالب في القائمة   │ ← appears after 4 s (SCN-SCAN-11)
│                                       │
├═══════════════════════════════════════┤ ← VerdictCard rises here, camera stays live
│  ✓   مسموح                            │
│  ──────────────────────────────────   │
│  عمر عادل فتحي                        │
│  مدني · KM-2610-7QX4PD · اللقاء ٢ من ٤ │
│                      (يختفي تلقائيًا)  │
└───────────────────────────────────────┘
```

### 7.4 Students — the roster

```
┌───────────────────────────────────────┐
│ الطلاب                                │
│ ETB-2610-A · اللقاء ٢ من ٤             │ ← caption: which roster this is
│ ┌───────────────────────────────────┐ │
│ │ 🔍 اسم أو هاتف أو رقم الحجز        │ │ ← search, debounced 300 ms
│ └───────────────────────────────────┘ │
│ [ لم يحضروا ٥ ] [ حضروا ٨ ] [ الكل ١٣ ] │ ← Chips with counts, "not yet" default
├───────────────────────────────────────┤
│ عمر عادل فتحي                         │ ← 72 px row
│ مدني · KM-2610-7QX4PD    ▪ لم يحضر    │
├───────────────────────────────────────┤
│ مريم هاني يوسف                        │
│ معماري · KM-2610-2DH5NC  ▪ حضر ١٠:٠١  │
└───────────────────────────────────────┘
       ↓ tap
┌─ BottomSheet ─────────────────────────┐
│ (ع) عمر عادل فتحي                     │
│ مدني · KM-2610-7QX4PD         [نسخ]  │
│ ٠١٠٠٠٠٠٠١٠١        [ اتصال ] [ واتساب ]│
│ ───────────────────────────────────── │
│ اللقاء ١ · ١٧ أكتوبر      ▪ حضر ١٠:٠٥ │
│ اللقاء ٢ · ٢٤ أكتوبر      ▪ لم يحضر   │
│ اللقاء ٣ · ٣١ أكتوبر      — قادم      │
│ اللقاء ٤ · ٧ نوفمبر       — قادم      │
│ ┌───────────────────────────────────┐ │
│ │     تسجيل الحضور يدويًا            │ │ ← primary; becomes "إلغاء التسجيل"
│ └───────────────────────────────────┘ │   for 5 min after this assistant's check-in
└───────────────────────────────────────┘
```

### 7.5 Profile

```
┌───────────────────────────────────────┐
│ حسابي                                 │
│ ┌───────────────────────────────────┐ │
│ │ (ص)  سارة محمود            ▪ نشط  │ │ ← identity card; name read-only
│ │      ٠١٠٠٠٠٠٠٠٠١                  │ │
│ │      مركز م. كريم مصطفى           │ │
│ └───────────────────────────────────┘ │
│ ───────────────────────────────────── │
│ بياناتي الشخصية                     › │ ← ListRow (chevron mirrored in RTL)
│ تغيير كلمة المرور                   › │
│ إعدادات التطبيق                     › │
│ المساعدة والدعم                     › │
│ ───────────────────────────────────── │
│ تسجيل الخروج                          │ ← danger ghost
│ تسجيل الخروج من كل الأجهزة            │ ← danger ghost + ConfirmSheet
│                                       │
│ الإصدار ١.٠.٠ (١٢)                    │ ← caption
└───────────────────────────────────────┘
```

### 7.6 Auth

```
sign in                            activate
┌─────────────────────────────┐    ┌─────────────────────────────┐
│          ▣                  │    │ ‹                           │
│   بوابة الحضور              │    │ تنشيط الحساب                │
│   مركز م. كريم مصطفى        │    │ أدخل رقم هاتفك والرمز الذي  │
│                             │    │ أعطاه لك المركز             │
│ رقم الهاتف                  │    │                             │
│ ┌───────────┬─────────────┐ │    │ رقم الهاتف                  │
│ │ +20       │ ٠١٠…        │ │    │ ┌─────────────────────────┐ │
│ └───────────┴─────────────┘ │    │ └─────────────────────────┘ │
│ كلمة المرور            👁   │    │ رمز التنشيط                 │
│ ┌─────────────────────────┐ │    │ ┌─┐┌─┐┌─┐┌─┐┌─┐┌─┐┌─┐┌─┐    │ ← CodeInput
│ └─────────────────────────┘ │    │ └─┘└─┘└─┘└─┘└─┘└─┘└─┘└─┘    │
│ ┌─────────────────────────┐ │    │ محاولتان متبقيتان            │
│ │       تسجيل الدخول      │ │    │ ┌─────────────────────────┐ │
│ └─────────────────────────┘ │    │ │        متابعة           │ │
│ أول مرة؟ تنشيط الحساب       │    │ └─────────────────────────┘ │
│ نسيت كلمة المرور؟           │    └─────────────────────────────┘
│ الحسابات يصدرها المركز      │
│ [ اتصال بالمركز ]           │
└─────────────────────────────┘
```

---

## 8. The five designed states

Every one of these is a **screen with a next action**, not a message. They carry the product (PRD MP5).

| State | Where | Says | Offers |
|---|---|---|---|
| **Window closed** | Home, Scan | When it opens, with a countdown, and the rule in one sentence | The students list (read-only) |
| **No meeting** | Home | "No meetings scheduled" or the next one's date | Refresh |
| **Offline** | Banner everywhere; full state on Scan | What cannot be done right now | Retry · the roster · (S9) the queue |
| **Camera not permitted** | Scan | Why the camera is needed, in one sentence | Allow · Open settings (when blocked) · Find the student in the list |
| **Server unreachable mid-scan** | Verdict card | "Couldn't reach the server — the student is not checked in yet" | Retry (same idempotency key) |

---

## 9. Voice

Plain, specific, active, Arabic first, sentence case. The button names the result and the confirmation repeats the verb: **"تسجيل الحضور" → "تم تسجيل الحضور"**. A refusal says what happened and what to do: **"هذه التذكرة لدورة SAFE، السبت ٢٤ أكتوبر ٦:٠٠ م"** — not "خطأ" and not a code. Never "عذرًا", never an exclamation mark, never "حدث خطأ ما". The assistant is never blamed: "لا يمكن المسح الآن" (scanning isn't possible now), not "أنت لا تستطيع".

The one word on the verdict card is fixed and never varies: **مسموح** · **تم مسبقًا** · **مرفوض** · **في الانتظار** (queued). Consistency is what makes it readable without reading.

---

## 10. Implementation notes

1. **One source of truth for colour.** `tailwind.config.js` holds the tokens; `src/theme/tokens.ts` re-exports the same values as typed constants for the places React Native needs a raw string (tab bar, `StatusBar`, camera overlay, haptics-free components). ESLint forbids a hex literal anywhere else.
2. **NativeWind 4 with Tailwind 3.** Not Tailwind 4 like the Website and Dashboard — NativeWind 4.1 requires Tailwind 3.4 (`BOILERPLATE_AUDIT` §1). The token *values* are identical across the three apps; only the plumbing differs.
3. **Logical direction only.** `ms-*`/`me-*`/`ps-*`/`pe-*`/`start-*`/`end-*`, `textAlign: "start"`. A literal `left`/`right`/`ml-*`/`mr-*` in a layout is a bug; ESLint flags the common ones.
4. **No `@apply` component classes** in the Tailwind plugin (the boilerplate's three are deleted) — compose with components, not with CSS indirection.
5. **StatusBar per screen:** `dark` content on paper screens, `light` on the scan screen, set on focus.
6. **Verdict card must be measured, not guessed.** Build it first (S5), look at it on a real phone in daylight at 100 % and 130 % font scale, and only then build the scan flow around it.
