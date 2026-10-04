# Software Requirements Specification (SRS)

## Engineer Course Platform — Assistant Scanner app (mobile), Version 1

| Item | Value |
|---|---|
| Document | Scanner app SRS v1.0 |
| Date | 2026-10-04 |
| Status | Draft for product-owner review (phase S3) |
| Owner | Mahmoud Samy (engineering) |
| Platform documents | `../SYSTEM.md` · `../Website/docs/SRS.md` (shared data model DR-01…19, business rules BR-01…20, QR format FR-TKT-02, check-in interfaces FR-INT-01…05) · `../Dashboard/docs/SRS.md` (assistants DSH-ASS-*, attendance DSH-ATT-*, data additions DR-20…23) |
| Related | `PRD.md` · `PHASES.md` · `DESIGN_SYSTEM.md` · `MARKET_RESEARCH.md` · `DUMMY_DATA.md` · `BOILERPLATE_AUDIT.md` |

### Revision history

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-10-04 | First issue. Closes Website FR-INT-03 (staff identity) and Dashboard DSH-ASS-05 (app access). Adds to the frozen check-in contract: reason codes `WRONG_SESSION`, `WINDOW_CLOSED`, `ASSISTANT_INACTIVE`, `DEVICE_REVOKED`; endpoints `/checkin/active`, `/checkin/roster`, `/checkin/manual`, `/checkin/sync`, `/checkin/undo`, `/assistant/auth/*`, `/assistant/me*`. See §7.6 — the Website backend must implement these. |

### Table of contents

1. Introduction · 2. Overall description · 3. Information architecture · 4. Functional requirements · 5. Business rules · 6. Data requirements · 7. External interfaces · 8. Non-functional requirements · 9. Acceptance criteria · 10. Scope boundaries · 11. Assumptions, dependencies, open questions · 12. Traceability · 13. Appendices

---

## 1. Introduction

### 1.1 Purpose

Define the exact behaviour of the **Assistant Scanner app**: the mobile application used by the centre's assistants to admit students to a course meeting by scanning the QR code on their ticket. It is the third client of the platform's shared backend and the only one that writes check-ins at scale.

### 1.2 Product vision

> The assistant opens the app at the door, sees which meeting is running and how many students have arrived, and admits each student in two taps — and the app makes it impossible to admit someone who did not pay for *this* meeting, or to admit anyone outside the lesson's time window.

### 1.3 Scope

**In V1:** phone + password sign-in with a one-time activation code issued from the Dashboard; a home tab summarising the active meeting; a scan tab that works only while the meeting's scan window is open; a students tab listing that meeting's roster with attendance and a manual check-in fallback; a profile tab for the assistant's own contact details, avatar, password and app settings. Arabic-first (RTL), English available.

**Not in V1:** §10.2.

### 1.4 Definitions

| Term | Meaning |
|---|---|
| **Assistant** | A centre staff member (Dashboard DR-21). The only user of this app. Has no Dashboard access (Dashboard DBR-01) |
| **Session** | A scheduled run of a course with capacity, price and location (Website DR-09) |
| **Meeting** | One dated occurrence inside a session (Website DR-10). **The app's unit of work** |
| **Scan window** | The period in which the app may record check-ins for a meeting: from `startsAt − 60 min` to `endsAt + 30 min`, decided by the server (§5 SBR-02) |
| **Active meeting** | A meeting whose scan window is open now |
| **Assignment** | The active meeting the assistant has selected on this device; attached to every scan |
| **Ticket** | The student's entry pass, issued for a `PAID` booking (Website DR-15) |
| **QR payload** | `TKT1.{ticketId}.{base64url HMAC-SHA256}` (Website FR-TKT-02, frozen by FR-INT-05) |
| **Verdict** | The outcome of one scan: admitted, already checked in, or a rejection reason code |
| **Check-in** | A `(ticketId, meetingId)` record (Website DR-16) with `source = SCANNER` and `checkedInBy` = the assistant (Dashboard DR-16a) |
| **Roster** | The students with a `PAID` booking on the active meeting's session |
| **Queue** | Scans recorded on the device while offline, awaiting server verification (S9) |

### 1.5 Conventions

`SCN-` functional requirement · `SBR-` business rule · `SDR-` data requirement · `SNFR-` non-functional · `SAC-` acceptance criterion. Priorities: **Must** (V1 cannot ship without it) · **Should** (V1 target, droppable under pressure with a note) · **Could** (if time allows) · **Later** (specified now, built later). Times are UTC in the API and `Africa/Cairo` in the UI. Money never appears in this app.

---

## 2. Overall description

### 2.1 Product perspective

```mermaid
flowchart LR
    S[Student<br/>QR on phone] -->|shows| A[Assistant<br/>Scanner app]
    A -->|/api/v1/assistant/auth/*| API[Shared backend<br/>Website /api/v1]
    A -->|/api/v1/checkin/*| API
    O[Owner] -->|Dashboard| API
    D[Dashboard] -->|creates assistants,<br/>activation codes| API
    API --> DB[(PostgreSQL)]
    API -->|check-ins appear live| D
```

The app is a **thin, untrusted client**. It holds no business logic that matters: every rule in §5 is enforced by the API, and the UI's job is to explain the rule before the assistant hits it. The app never sees the HMAC secret, payment data, or any session other than the one it is admitting.

### 2.2 Product functions

1. Activate a centre-issued account and sign in with a phone number and password.
2. Show the active meeting: course, session, room, time, scan-window state, arrived/expected count.
3. Scan student QR codes continuously and record check-ins, with an unmistakable verdict per scan.
4. List the meeting's roster with per-student attendance; search it; check a student in manually; undo a recent mistake.
5. Maintain the assistant's own contact details, avatar, password, language and scan preferences.

### 2.3 User classes

| Class | Count | Characteristics |
|---|---|---|
| **Assistant** | 1–2 per meeting, a handful per centre | Arabic-speaking, own mid-range Android phone, non-technical, standing, in a hurry, intermittent 4G. May be deactivated at any time by the owner |
| **Owner / Admin** | — | **Not a user of this app.** Creates assistants and activation codes in the Dashboard and reads the results there |

### 2.4 Operating environment

| Item | Requirement |
|---|---|
| Platforms | Android 8.0 (API 26)+ · iOS 15.1+ (Expo SDK 54 floor) |
| Form factor | Phone, portrait only. Tablets render at phone layout; no landscape in V1 |
| Build | Development in **Expo Go** (`expo-camera` is bundled there, scanning included). **EAS builds** from S10 for the native config the plugin applies (Arabic camera-permission string, icon, splash, `kmscanner://` scheme), release-representative performance, and distribution (`BOILERPLATE_AUDIT` B-12) |
| Distribution | Internal: EAS internal distribution (Android APK / iOS ad-hoc or TestFlight). Not a public store listing in V1 |
| Network | 4G/Wi-Fi, assumed intermittent. Online-first (SBR-10) |
| Hardware | Rear camera required; torch optional; haptics optional |
| Locale | Arabic (RTL) default, English (LTR) available. Latin digits in both (platform rule) |

### 2.5 Design and implementation constraints

| ID | Constraint |
|---|---|
| SC-01 | **React Native + Expo (SDK 54) with NativeWind**, on the user's existing boilerplate. Versions in `package.json` are pinned deliberately and must not be bumped in V1 (`BOILERPLATE_AUDIT` §1) |
| SC-02 | The backend is the Website's `/api/v1`. The Scanner app adds **no backend of its own** |
| SC-03 | The admin API is forbidden to this client (Dashboard DBR-01). Everything the app needs must exist under `/api/v1/assistant/*` or `/api/v1/checkin/*` |
| SC-04 | The QR verification algorithm and the FR-INT-01 reason codes are **frozen** (Website FR-INT-05). New codes may be *added* (§7.6); existing ones never change meaning |
| SC-05 | The HMAC secret stays on the server. The app cannot and must not verify a signature locally (§8.2) |
| SC-06 | Until the backend ships `/checkin/*`, the app runs against a **mock transport** with the identical contract (§7.7) |
| SC-07 | `expo-camera`: one live preview at a time; iOS scans QR only; the code should fill most of the frame on Android |
| SC-08 | Tokens live in `expo-secure-store`, as two short values (≤ 2048 bytes each) |
| SC-09 | Brand, tokens and fonts come from the platform design language (`DESIGN_SYSTEM.md`), shared with the Website and Dashboard |

### 2.6 Assumptions

Listed with the open questions in §11.

---

## 3. Information architecture

### 3.1 Screen map

```
Cold start  ──►  session restore  ──►  signed in?  ──yes──►  Tabs
                                           │
                                           no
                                           ▼
                            ┌── Sign in (phone + password)
                            │        │
                            │        └── "First time? Activate" ──► Activate (phone + code) ──► Set password ──┐
                            │                                                                                  │
                            └──────────────────────────────────────────────────────────────────────────────────┘
Tabs (bottom, 4)
├── Home        active meeting · window gauge · arrived/expected · recent scans · door picker
├── Scan        camera · viewfinder · torch · verdict sheet          (disabled outside the window)
├── Students    roster · search · attendance filter · manual check-in
└── Profile     identity card · personal info · password · settings · help · sign out

Modals / sheets
├── Student sheet          (bookingId)   per-meeting attendance, call/WhatsApp, check in, undo
├── Verdict sheet                        the result of one scan
├── Door picker sheet                    when two or more meetings are open (SBR-03)
├── Profile · Personal info / Change password / Settings / Help
├── Sync report                          result of flushing the offline queue (S9)
└── No network                           full screen only when the app cannot start
```

### 3.2 Routes (`expo-router`)

| Route | Screen | Guard |
|---|---|---|
| `/` | Cold-start splash + session restore | — |
| `/(auth)/sign-in` | Sign in | redirects to tabs if a valid session exists |
| `/(auth)/activate` | Activation code | — |
| `/(auth)/set-password` | Set the first password | requires an activation ticket |
| `/(root)/(tabs)/` | Home | signed in |
| `/(root)/(tabs)/scan` | Scan | signed in |
| `/(root)/(tabs)/students` | Students | signed in |
| `/(root)/(tabs)/profile` | Profile | signed in |
| `/(modals)/student/[bookingId]` | Student sheet | signed in |
| `/(modals)/profile/personal-info` · `/password` · `/settings` · `/help` | Profile modals | signed in |
| `/(modals)/sync-report` | Queue sync report | signed in |
| `/no-network` | Offline, cannot start | — |

Deep links (`kmscanner://`) are **not** exposed in V1 (§10.2): there is nothing a link should open, and a scanner is a bad place for an unauthenticated entry point.

### 3.3 Navigation rules

| ID | Requirement | Priority |
|---|---|---|
| SCN-NAV-01 | Bottom tab bar with four tabs in a fixed order (Home · Scan · Students · Profile), Arabic labels under 20 px icons, safe-area padding, 44 px minimum targets. | Must |
| SCN-NAV-02 | The **Scan** tab is visually disabled (reduced-contrast icon + label, not hidden) when no scan window is open; tapping it opens Home's "window closed" explanation rather than a dead screen. | Must |
| SCN-NAV-03 | The Scan tab shows a small dot badge while a scan window is open, so the assistant can tell at a glance that the door is live. | Should |
| SCN-NAV-04 | Hardware/gesture back behaves natively: it closes a sheet, pops a modal, and on a root tab it exits the app (never navigates between tabs). | Must |
| SCN-NAV-05 | Switching tabs **unmounts the camera** (SC-07) and preserves the roster's scroll position and search term for the session. | Must |
| SCN-NAV-06 | No drawer, no nested stack deeper than two levels, no tab-inside-tab. | Must |

---

## 4. Functional requirements

### 4.1 Global / cross-cutting (SCN-GEN)

| ID | Requirement | Priority |
|---|---|---|
| SCN-GEN-01 | The app shall be Arabic-first (RTL) with every screen also correct in English (LTR). All layout uses logical direction (start/end), never left/right. | Must |
| SCN-GEN-02 | No user-visible string is written in a component. All copy lives in `src/i18n/messages/{ar,en}.ts` with typed keys and ICU plurals (Arabic has six plural forms). | Must |
| SCN-GEN-03 | Changing the language requires an application reload (React Native cannot flip layout direction live); the app shall state this and reload itself on confirmation. | Must |
| SCN-GEN-04 | Every screen respects safe areas (notch, dynamic island, status bar, gesture bar) via `useSafeAreaInsets`; no hard-coded status-bar spacing. The Scan screen deliberately draws the camera under the status bar but keeps all controls inside the safe area. | Must |
| SCN-GEN-05 | A persistent, non-blocking **offline banner** appears within 2 s of losing connectivity and disappears on recovery; it names what cannot be done now ("No connection — check-ins can't be recorded"). | Must |
| SCN-GEN-06 | Every asynchronous view has four designed states: **loading** (skeleton at the real layout), **empty**, **error** (what happened + what to do + Retry), **permission/blocked**. No bare spinner and no bare "Something went wrong". | Must |
| SCN-GEN-07 | Every destructive or state-changing action gives feedback within 150 ms (button spinner keeping its label, haptic, or toast) and a result message that repeats the verb. | Must |
| SCN-GEN-08 | The app keeps a **server-time offset** refreshed with every successful request (`serverTime` header/field) and uses it for every countdown and "arrived at" display. The device clock is never used for a decision. | Must |
| SCN-GEN-09 | The app shall never display a student's email address or any monetary amount (SNFR-PRIV-01). | Must |
| SCN-GEN-10 | On an unrecoverable JS error the app shows a branded error screen with "Try again" (reload) and "Sign out", not a red box or a blank screen. | Must |
| SCN-GEN-11 | Pull-to-refresh on Home and Students re-fetches the active meeting and roster. | Should |
| SCN-GEN-12 | The app version and build number are visible in Profile → Help, for support calls. | Should |
| SCN-GEN-13 | Reduced-motion and larger-text accessibility settings are respected (`prefers-reduced-motion` equivalent via `AccessibilityInfo`; layouts tolerate font scaling to 130 %). | Should |

### 4.2 Authentication & activation (SCN-AUTH)

> Closes Website FR-INT-03 (staff identity) and Dashboard DSH-ASS-05 (app access).

| ID | Requirement | Priority |
|---|---|---|
| SCN-AUTH-01 | Sign-in identity is the assistant's **Egyptian mobile number** (entered as `01XXXXXXXXX`, sent as E.164 `+201XXXXXXXXX`) plus a password. There is no email login and no social login. | Must |
| SCN-AUTH-02 | **Activation:** an assistant with no password enters their phone number and the **activation code** issued in the Dashboard (8 characters, Crockford base32, single-use, 7-day expiry) and is then required to set a password. Successful activation signs them in and sets `appAccess = ACTIVE`. | Must |
| SCN-AUTH-03 | Password rules: 8–64 characters, at least one letter and one digit, not equal to the phone number, checked against a short list of obvious values. Validated on the server; the same rules are mirrored in the client for immediate feedback. | Must |
| SCN-AUTH-04 | On success the API returns an **access token** (15 min) and a **refresh token** (60 days, rotated on every use) plus the assistant profile. Both tokens are stored in `expo-secure-store` as separate keys; the profile is held in memory and in the RTK Query cache only. | Must |
| SCN-AUTH-05 | The session survives app restarts: on cold start the app restores the tokens, calls `GET /assistant/me`, and goes straight to Home. If that call fails with a **network** error the app enters the signed-in state offline-first; if it fails with 401 after refresh, or with `ASSISTANT_INACTIVE` / `DEVICE_REVOKED`, it signs out and clears every cache. | Must |
| SCN-AUTH-06 | A 401 on any request triggers a single-flight refresh-and-retry; concurrent 401s wait on the same refresh promise. A failed refresh signs the device out with the reason shown on the sign-in screen ("Your session expired — sign in again"). | Must |
| SCN-AUTH-07 | Sign-in is rate-limited by the server (10 attempts per phone per hour, 30 per IP per hour) and the client shows the remaining wait on 429. Errors are generic ("Wrong phone number or password") and never reveal whether the account exists. | Must |
| SCN-AUTH-08 | **Sign out** clears secure storage, the RTK Query cache, the offline queue (after warning if it is non-empty) and returns to sign-in. **Sign out of all devices** revokes every refresh token for this assistant. | Must |
| SCN-AUTH-09 | There is **no registration** anywhere in the app. The sign-in screen states that accounts are created by the centre and offers "Activate my account" and "Call the centre". | Must |
| SCN-AUTH-10 | There is **no self-service password reset** in V1. "Forgot password?" explains that the centre issues a new activation code, with a call/WhatsApp action to the centre's number. | Must |
| SCN-AUTH-11 | Each activation records a device (`platform`, `model`, `osVersion`, app version, a generated `deviceId`) so the Dashboard can show last activity and revoke a device. Max 3 active devices per assistant; activating a fourth signs out the oldest and tells the assistant. | Should |
| SCN-AUTH-12 | Biometric unlock (`expo-local-authentication`) to re-enter the app without retyping the password. | Could |
| SCN-AUTH-13 | A field-level "show password" toggle, `autoComplete`/`textContentType` hints, numeric keypad for the phone, and submit-on-keyboard-return. | Must |

### 4.3 Home — active meeting (SCN-HOME)

> The one question: **"Am I at the right door, and is it open?"**

| ID | Requirement | Priority |
|---|---|---|
| SCN-HOME-01 | Home shall show the **active meeting**: course title, session code, meeting number ("Meeting 2 of 4"), date and start–end time in Cairo time, location name and room, and the instructor's name. | Must |
| SCN-HOME-02 | A **window gauge** shall show the scan window as a horizontal time bar with a now-marker, plus a one-line statement in words: "Scanning open — closes in 1 h 42 m" / "Opens in 25 m" / "Closed 2 h ago". The countdown uses server time (SCN-GEN-08) and ticks once per second without re-fetching. | Must |
| SCN-HOME-03 | An **arrived/expected** figure shall show checked-in count of the paid roster for this meeting ("8 of 13 arrived · 5 not yet"), refreshed by polling every 30 s while a window is open and on pull-to-refresh. | Must |
| SCN-HOME-04 | The screen's primary action is **Start scanning** (safety yellow), enabled only while the window is open; when it is closed the same area shows the window state and a secondary action **Open the students list**. | Must |
| SCN-HOME-05 | **Recent scans** shall list this device's last 10 verdicts (time, student name, outcome badge), newest first, tappable to the student sheet. Cleared on sign-out. | Should |
| SCN-HOME-06 | **No active meeting:** a designed state naming the next upcoming meeting and when its window opens ("The next door opens Saturday 17 Oct at 17:00"), or, with nothing scheduled, "No meetings scheduled" with a refresh action. | Must |
| SCN-HOME-07 | **Two or more open windows** (SBR-03): the assistant chooses a door; the choice is shown as a line under the title ("You're on: ETABS · Room 2") with a **Change** action, persists for the lifetime of the window, and is attached to every scan. | Must |
| SCN-HOME-08 | If the chosen meeting's window closes while the app is open, Home updates itself within 30 s, the Scan tab disables, and a toast says the window has closed. | Must |
| SCN-HOME-09 | While the offline queue is non-empty, Home shows a queue strip ("4 scans waiting to be sent") with a **Send now** action and a link to the sync report. | Should (S9) |

### 4.4 Scan (SCN-SCAN)

> The one question: **"Can this student come in?"**

| ID | Requirement | Priority |
|---|---|---|
| SCN-SCAN-01 | The screen shall request camera permission **at this point in the journey**, not at launch, with a one-screen explanation first ("The camera is used only to read the ticket code"). Handle granted, denied, permanently denied (offer Settings), and restricted/unavailable (offer the manual roster path). | Must |
| SCN-SCAN-02 | A live rear-camera preview with a centred **viewfinder frame**, a dimmed surround, and a one-line instruction. QR only (`barcodeTypes: ["qr"]`). | Must |
| SCN-SCAN-03 | Scanning shall be **continuous**: the assistant does not tap to scan. The camera stays mounted and the verdict appears as a bottom sheet above it. | Must |
| SCN-SCAN-04 | Repeat reads shall be suppressed: the same payload is ignored for 3 s, and any payload is ignored while a verdict sheet for a *different* payload is still open. | Must |
| SCN-SCAN-05 | A payload that does not match `TKT1.{uuid}.{base64url}` shall be rejected **on the device**, with no network call, as "Not a ticket code" — this is the common case of pointing the camera at any other QR code. | Must |
| SCN-SCAN-06 | A valid-shaped payload shall be sent to `POST /checkin/confirm` with the payload, the chosen `meetingId`, a client-generated `clientScanId` (UUID, the idempotency key) and the device id. The app shall **not** pre-call `/verify` on the scan path (one round trip at the door — SD-007). | Must |
| SCN-SCAN-07 | **Verdict sheet** — exactly three visual outcomes, each with an icon shape, a colour, and an Arabic word; never colour alone: **Admitted** (green, ✓, "مسموح") · **Already checked in** (amber, ⟳, "تم مسبقًا" — with the first check-in time and the assistant who did it) · **Rejected** (red, ✕, "مرفوض" — with the reason in plain words). Each shows the student's full name and department. Success auto-dismisses after 2.5 s; the other two stay until dismissed. | Must |
| SCN-SCAN-08 | Reason codes shall be shown as plain Arabic sentences that say what the assistant should do, per the table in §7.4 — not as codes, and never as "error". | Must |
| SCN-SCAN-09 | Feedback shall be multi-modal: a short haptic (success: light; already: double; rejected: error pattern), an optional beep (Profile setting, default on), and the sheet. | Must |
| SCN-SCAN-10 | A **torch** toggle shall be available on the screen at all times (icon button, accessible name, remembers its last state within the session; Profile can set the default). | Must |
| SCN-SCAN-11 | After 4 s without a successful read, a quiet hint shall offer **"Can't scan? Find the student in the list"**, deep-linking to the Students tab with the search field focused. | Should |
| SCN-SCAN-12 | A compact counter on the scan screen shall show the arrived/expected figure so the assistant never leaves the camera to check progress. | Should |
| SCN-SCAN-13 | Outside the scan window the camera shall not mount at all; the screen shows the window state (same gauge as Home) and the students-list action. | Must |
| SCN-SCAN-14 | While offline: V1 **blocks** scanning with a clear state and points to the roster/paper fallback. With the queue feature (S9) the app instead accepts a shape-valid payload, stores it, and shows a distinct fourth outcome **"Queued — not verified"** (neutral, ⏱) that must never be presented as admitted. | Must (block) / Should (queue, S9) |
| SCN-SCAN-15 | The camera shall be released when the screen loses focus, the app backgrounds, or the window closes, and re-acquired on return (SC-07, battery). | Must |
| SCN-SCAN-16 | Screen-reader users shall be able to complete a check-in without the camera, through the Students tab; the scan screen announces each verdict in a live region. | Must |

### 4.5 Students — roster (SCN-STU)

> The one question: **"Who is registered for this meeting, and who hasn't arrived?"**

| ID | Requirement | Priority |
|---|---|---|
| SCN-STU-01 | The tab shall list the **paid roster of the active meeting's session**, sorted by attendance then name: not-yet-arrived first by default, so the list shrinks as the door works. | Must |
| SCN-STU-02 | Each row shows: full name, department, booking reference (`dir="ltr"`), and an attendance badge for **this meeting** — **Arrived HH:MM** / **Not yet** — plus overall attendance for the session in words ("2 of 4 meetings"). | Must |
| SCN-STU-03 | Rows shall never show amount paid, payment status or email (SCN-GEN-09, SNFR-PRIV-01). | Must |
| SCN-STU-04 | **Search** by name, phone or booking reference, debounced 300 ms, matching from any word boundary, case- and Arabic-diacritic-insensitive. The search term is never put in a URL, a log or analytics. | Must |
| SCN-STU-05 | **Filter** chips: All · Not yet · Arrived. Counts on each chip. | Must |
| SCN-STU-06 | Tapping a row opens the **student sheet**: name, department, phone with Call and WhatsApp actions, booking reference (copyable), a per-meeting attendance list for the whole session, and the primary action **Check in** (or **Undo check-in** per SBR-08). | Must |
| SCN-STU-07 | **Manual check-in** shall go through `POST /checkin/manual` with `{ meetingId, bookingId, clientScanId }`, producing the same verdict shapes as a scan and the same `source = SCANNER` record. The sheet closes on success and the row updates in place. | Must |
| SCN-STU-08 | The list shall render smoothly at 200 rows (`FlatList`, stable keys, no `map`), with skeleton rows while loading, an empty state ("Nobody has booked this session yet"), a no-results state with **Clear search**, and an error state with Retry. | Must |
| SCN-STU-09 | The roster shall refresh on pull-to-refresh, on tab focus, and by polling every 60 s while a window is open — so a student admitted on the other assistant's phone disappears from this list. | Must |
| SCN-STU-10 | With no active meeting the tab shows the next meeting's roster read-only, clearly labelled, with check-in disabled. | Should |
| SCN-STU-11 | The roster shall not be written to device storage (SNFR-PRIV-03); it lives in the in-memory cache and is dropped on sign-out. | Must |

### 4.6 Profile (SCN-PRO)

| ID | Requirement | Priority |
|---|---|---|
| SCN-PRO-01 | An identity card at the top: avatar (photo or initials), full name, phone, active badge, and the centre's name. | Must |
| SCN-PRO-02 | **Full name is read-only**, with a one-line note: "Your name is set by the centre." | Must |
| SCN-PRO-03 | **Personal info** (modal): **email** (optional, validated) and **avatar** are freely editable; **phone** is editable but, because it is the sign-in identity, requires the current password in the same form and may return `PHONE_TAKEN` (409) mapped to a field error. Changing the phone signs out other devices. | Must |
| SCN-PRO-04 | **Avatar**: pick from library or take a photo (`expo-image-picker`), square crop, JPG/PNG/WebP ≤ 2 MB, uploaded to `POST /assistant/me/avatar`; client-side size/type check for UX, server-side for safety; EXIF stripped on the server. Shows upload progress, failure with retry, and a Remove action. | Must |
| SCN-PRO-05 | **Change password**: current + new + confirm, same rules as SCN-AUTH-03, server errors mapped to fields, success toast, other devices signed out. | Must |
| SCN-PRO-06 | **Sign out** and **Sign out of all devices**, the second behind a confirmation naming the consequence. | Must |
| SCN-PRO-07 | **Settings**: language (AR/EN, with the reload notice), scan sound on/off, haptics on/off, torch default on/off, keep-screen-awake while scanning on/off. Stored on the device (non-sensitive) except the language, which is also saved to the profile. | Should |
| SCN-PRO-08 | **Help**: the centre's phone and WhatsApp, a short "what to do if scanning fails" list, app version and build, and a **Copy diagnostics** action (device model, OS, app version, last sync time, queue length — no student data). | Should |
| SCN-PRO-09 | Unsaved changes in any profile form prompt before leaving (back gesture, close button, tab switch). | Must |

### 4.7 Offline queue (SCN-QUE) — phase S9, Should

| ID | Requirement | Priority |
|---|---|---|
| SCN-QUE-01 | While offline, a shape-valid scan shall be appended to a device queue holding only `{ clientScanId, payload, meetingId, scannedAt }` — **no student data** — capped at 200 entries, with the oldest-first order preserved. | Should |
| SCN-QUE-02 | A queued scan is shown as **"Queued — not verified"** and the UI shall never state or imply that the student was admitted. | Should |
| SCN-QUE-03 | On reconnection (and on Home's **Send now**) the queue is flushed to `POST /checkin/sync` in batches of 25, idempotent by `clientScanId`, with retry and exponential backoff. | Should |
| SCN-QUE-04 | After a flush the app shall show a **sync report**: how many were admitted, how many were already checked in, and each rejection with the student's name and reason, so the assistant knows who got in without a valid ticket. | Should |
| SCN-QUE-05 | The queue shall be cleared only after a server acknowledgement per entry. Signing out with a non-empty queue warns first and offers to send. | Should |
| SCN-QUE-06 | A queue entry older than 24 h is dropped on flush and reported as expired. | Should |

---

## 5. Business rules

Website **BR-01…BR-20 apply unchanged**; BR-10 (one check-in per ticket per meeting) is the core rule this app serves. These rules add what the Scanner introduces. **Every rule is enforced by the API; the app explains it.**

| ID | Rule |
|---|---|
| SBR-01 | Only an **active** assistant with `appAccess = ACTIVE` may call `/checkin/*`. A deactivated assistant is rejected with `ASSISTANT_INACTIVE` and the device signs out (Dashboard DSH-ASS-03). |
| SBR-02 | A check-in may be recorded only inside the meeting's **scan window**: `startsAt − scanOpensBeforeMinutes` (default **60**, matching Dashboard DBR-13) to `endsAt + scanClosesAfterMinutes` (default **30**). Both are SiteSettings values (SDR-03). Outside it the API returns `WINDOW_CLOSED`. |
| SBR-03 | The window is evaluated against **server time**. A device with a wrong clock changes nothing except its own countdown display. |
| SBR-04 | A scan is always recorded against **one explicit `meetingId`** sent by the client. The server verifies that meeting's window is open and that the assistant is permitted; it never guesses the meeting. |
| SBR-05 | A ticket is admitted only when the booking is `PAID`, the ticket is `VALID` or `CHECKED_IN`, the signature verifies, and the ticket's **session owns the requested meeting**. A ticket for another session returns `WRONG_SESSION`. |
| SBR-06 | A second check-in for the same `(ticketId, meetingId)` returns `ALREADY_CHECKED_IN` with the first check-in's time and actor (Website BR-10, FR-INT-02). It is **not** an error — it is a normal, expected verdict. |
| SBR-07 | `clientScanId` makes every check-in **idempotent**: a retried request returns the original result instead of creating a second record. |
| SBR-08 | An assistant may **undo** only a check-in they created on this meeting, within **5 minutes**, and only once; the record is soft-deleted (`undoneAt`, `undoneBy` — Dashboard DR-16a) and remains in the audit log. Anything else is the owner's job in the Dashboard. |
| SBR-09 | A manual check-in produces the same record as a scan (`source = SCANNER`, `checkedInBy` = assistant) and is additionally flagged `method = MANUAL` for the audit trail (SDR-01). |
| SBR-10 | The app is **online-first**: a verdict is authoritative only when it comes from the server. Anything recorded offline is "queued, not verified" until the server answers (SCN-QUE-02). |
| SBR-11 | The app never reveals whether a scanned code *exists* beyond what the reason code says, and never shows data for a ticket belonging to another session beyond the course title and time needed to redirect the student (SBR-05). |
| SBR-12 | An assistant sees only the roster of a session with a meeting whose window is open (or the next upcoming meeting, read-only — SCN-STU-10). No history, no other courses, no exports. |
| SBR-13 | An activation code is single-use, expires after 7 days, and is invalidated when a new one is issued for the same assistant. Five wrong attempts lock activation for that phone for 1 hour. |
| SBR-14 | Changing the password or the phone number revokes every other device's refresh token (SCN-PRO-03/05). |
| SBR-15 | A refresh token is rotated on every use; a reused (already-rotated) token revokes the whole family and forces sign-in — standard replay protection. |

---

## 6. Data requirements

### 6.1 Shared model

The app consumes the platform model **DR-01…DR-19** (Website SRS §6.2) and the Dashboard additions **DR-16a, DR-21** (assistants). It **stores nothing** of its own on the server beyond the entities below.

```mermaid
erDiagram
    ASSISTANT ||--o{ ASSISTANT_DEVICE : "signs in from"
    ASSISTANT ||--o{ ACTIVATION_CODE : "is issued"
    ASSISTANT ||--o{ CHECK_IN : records
    SESSION ||--|{ MEETING : "consists of"
    MEETING ||--o{ CHECK_IN : "attended at"
    TICKET ||--o{ CHECK_IN : records
    BOOKING ||--o| TICKET : issues
    SESSION ||--o{ BOOKING : receives
    STUDENT ||--o{ BOOKING : makes
```

### 6.2 Additions required for the Scanner app

Added to the shared Prisma schema with the check-in API (Website Phase 8+). Flagged for the backend in §7.6.

| ID | Entity / change | Key attributes |
|---|---|---|
| SDR-01 | **CheckIn** (additions to DR-16/16a) | `method` (`SCAN` / `MANUAL`), `clientScanId` (unique per `(assistantId, meetingId)`, idempotency), `deviceId?`, `queuedAt?` (set when the scan happened offline, so the audit shows the real door time) |
| SDR-02 | **Assistant** (additions to DR-21) | `passwordHash` (argon2id, null until activation), `passwordSetAt?`, `lastLoginAt?`, `failedLoginCount`, `lockedUntil?`. `appAccess` (`NONE` / `INVITED` / `ACTIVE`) and `isActive` already exist |
| SDR-03 | **SiteSettings** (additions to DR-18) | `scanOpensBeforeMinutes` (default 60), `scanClosesAfterMinutes` (default 30), `undoWindowMinutes` (default 5), `maxDevicesPerAssistant` (default 3) |
| SDR-04 | **AssistantDevice** | `assistantId`, `deviceId` (client-generated UUID), `platform`, `model`, `osVersion`, `appVersion`, `refreshTokenHash`, `createdAt`, `lastSeenAt`, `revokedAt?`, `revokedBy?` |
| SDR-05 | **ActivationCode** | `assistantId`, `codeHash`, `expiresAt`, `usedAt?`, `createdById` (admin), `attemptCount` |
| SDR-06 | **AuditLog** (DR-22) — new actions | `assistant.activate`, `assistant.login`, `assistant.login_failed`, `assistant.logout_all`, `assistant.password_change`, `assistant.phone_change`, `checkin.scan`, `checkin.manual`, `checkin.undo`, `checkin.sync` |

### 6.3 Derived values (computed by the API)

| Value | Rule |
|---|---|
| Scan-window state | `OPENS_IN` / `OPEN` / `CLOSED` from SBR-02 against server time |
| Arrived / expected | Check-ins for `(meetingId)` not undone ÷ `PAID` bookings on the session |
| Per-student attendance for the session | "n of m meetings", matching Dashboard DSH-ATT-02 |
| Verdict | §7.4 decision table |

### 6.4 On-device data

| Data | Store | Lifetime | Note |
|---|---|---|---|
| Access token, refresh token | `expo-secure-store`, separate keys, `WHEN_UNLOCKED_THIS_DEVICE_ONLY` | Until sign-out / rotation | SC-08 |
| `deviceId` | `expo-secure-store` | Until uninstall | Device identity |
| Language, scan sound, haptics, torch default | `AsyncStorage` | Until changed | Non-sensitive |
| Offline queue (S9) | `AsyncStorage`, payload + ids only | Until acknowledged, max 24 h | **No student data** (SCN-QUE-01) |
| Roster, active meeting, profile | In-memory (RTK Query) only | Until sign-out or app close | SCN-STU-11 |
| Recent scans (last 10) | In-memory only | Until sign-out or app close | SCN-HOME-05 |

**Nothing identifying a student is ever written to device storage.** That is the single privacy rule of this app (SNFR-PRIV-03).

---

## 7. External interface requirements

### 7.1 User interface

| ID | Requirement |
|---|---|
| SUI-01 | Implements `DESIGN_SYSTEM.md` ("Drawing Sheet · Door"): the platform's tokens, the brand type pair, mobile-native components. |
| SUI-02 | Phone, portrait. Verified at **360×640** (small Android), **390×844** (iPhone 14/15), **412×915** (common Android), and with font scaling at 130 %. |
| SUI-03 | RTL-first using logical styles only; Latin codes, references and phone numbers isolated with `dir="ltr"`; Latin digits in both locales. |
| SUI-04 | Touch targets ≥ 48×48 px (Android guidance, stricter than the web apps' 44); text inputs ≥ 16 px. |
| SUI-05 | Self-hosted Alexandria + IBM Plex Sans Arabic as **TTF** (RN cannot use woff2), loaded once via the `expo-font` config plugin. |
| SUI-06 | The scan surface is dark (`ink`); every other surface is paper/sheet. Status-bar style switches per screen. |

### 7.2 Software interface — conventions

Base URL `EXPO_PUBLIC_API_URL` (e.g. `https://{domain}/api/v1`). The Scanner uses **only** `/assistant/*` and `/checkin/*`.

| Item | Rule |
|---|---|
| Auth | `Authorization: Bearer <accessToken>`. **Not** a cookie — unlike the Dashboard, this is a native client; httpOnly cookies give no benefit and break token rotation on mobile |
| Client identity | `X-Client: scanner` and `X-Client-Version: <appVersion>` on every request (lets the backend refuse an old build) |
| Idempotency | `Idempotency-Key: <clientScanId>` on every check-in-creating request |
| Lists | `{ data: T[], meta: { total } }`; the roster is not paginated (a session holds ≤ ~40 students) |
| Single items | `{ data: T }` |
| Errors | `{ error: { code, message, fields? } }` — the platform shape. Codes: `UNAUTHENTICATED` 401, `FORBIDDEN` 403, `NOT_FOUND` 404, `VALIDATION_FAILED` 422, `CONFLICT` 409, `RATE_LIMITED` 429 |
| Server time | Every response carries `serverTime` (ISO-8601 UTC) at the top level, consumed by SCN-GEN-08 |
| Time / money | UTC ISO-8601. **No monetary field is exposed to this client at all** |
| Bilingual | `{ ar, en }` objects, as the platform |
| Timeout | 10 s default (`EXPO_PUBLIC_API_TIMEOUT`); **4 s** on the check-in path, because a door cannot wait |

### 7.3 Endpoints

| Method | Path | Purpose | Requirement |
|---|---|---|---|
| POST | `/assistant/auth/activate` | `{ phone, code, device }` → `{ activationTicket }` (5 min) | SCN-AUTH-02 |
| POST | `/assistant/auth/set-password` | `{ activationTicket, password }` → tokens + profile | SCN-AUTH-02/03 |
| POST | `/assistant/auth/login` | `{ phone, password, device }` → tokens + profile | SCN-AUTH-01/04 |
| POST | `/assistant/auth/refresh` | `{ refreshToken }` → rotated pair | SCN-AUTH-06, SBR-15 |
| POST | `/assistant/auth/logout` | revoke this device | SCN-AUTH-08 |
| POST | `/assistant/auth/logout-all` | revoke every device | SCN-AUTH-08 |
| GET | `/assistant/me` | profile + `appAccess` + `isActive` + centre contact | SCN-AUTH-05, SCN-PRO-01 |
| PATCH | `/assistant/me` | `{ email? }` · `{ phone, currentPassword }` | SCN-PRO-03 |
| POST | `/assistant/me/password` | `{ currentPassword, newPassword }` | SCN-PRO-05 |
| POST | `/assistant/me/avatar` | multipart image → `{ url }` | SCN-PRO-04 |
| GET | `/checkin/active` | open (and next upcoming) meetings with window, session facts, arrived/expected | SCN-HOME-01…08 |
| GET | `/checkin/meetings/{meetingId}/roster` | paid roster + per-meeting and per-session attendance | SCN-STU-01/02/09 |
| POST | `/checkin/verify` | `{ payload, meetingId }` → verdict, **read-only** (FR-INT-01) | used by Students "check ticket" and tests |
| POST | `/checkin/confirm` | `{ payload, meetingId, clientScanId, deviceId }` → verdict + record (FR-INT-02) | SCN-SCAN-06 |
| POST | `/checkin/manual` | `{ bookingId, meetingId, clientScanId }` → verdict + record | SCN-STU-07 |
| POST | `/checkin/undo` | `{ checkInId }` within the undo window | SBR-08 |
| POST | `/checkin/sync` | `{ scans: [{ clientScanId, payload, meetingId, scannedAt }] }` → per-entry verdicts | SCN-QUE-03 (S9) |

### 7.4 Verdict decision table (the frozen contract plus this app's additions)

Evaluated in this order; the first match wins.

| Order | Condition | Code | Verdict | Arabic shown to the assistant (gloss) |
|---|---|---|---|---|
| 0 | Payload shape wrong (client-side) | `MALFORMED` * | Rejected | "This isn't a ticket code" |
| 1 | Assistant inactive / no app access | `ASSISTANT_INACTIVE` * | Blocked | "Your access was removed — call the centre" (signs out) |
| 2 | Device revoked | `DEVICE_REVOKED` * | Blocked | "This device was signed out" (signs out) |
| 3 | Scan window not open for `meetingId` | `WINDOW_CLOSED` * | Rejected | "Scanning isn't open for this meeting" |
| 4 | Signature fails | `INVALID_SIGNATURE` | Rejected | "This code isn't valid — it wasn't issued by us" |
| 5 | Ticket not found | `NOT_FOUND` | Rejected | "No ticket for this code" |
| 6 | Booking not `PAID` | `NOT_PAID` | Rejected | "This booking isn't paid" |
| 7 | Booking/ticket cancelled or refunded | `CANCELLED` | Rejected | "This ticket was cancelled" |
| 8 | Ticket expired | `EXPIRED` | Rejected | "This ticket has expired" |
| 9 | Ticket's session ≠ this meeting's session | `WRONG_SESSION` * | Rejected | "Wrong door — this ticket is for {course}, {day} at {time}" |
| 10 | Session owns no meeting today / this meeting | `NO_MEETING_TODAY` | Rejected | "No meeting today for this ticket" |
| 11 | Already checked in for this meeting | `ALREADY_CHECKED_IN` | Already | "Already checked in at {time} by {assistant}" |
| 12 | All checks pass | `VALID` | Admitted | "Let them in" |

`*` = **added by this SRS** to the FR-INT-01 set; existing codes keep their meaning (SC-04). Every rejection response includes the minimal summary FR-INT-01 defines (student name, course, session, today's meeting, attended count) **only when the ticket is genuine and belongs to this centre** — never for `INVALID_SIGNATURE` or `NOT_FOUND` (SBR-11).

### 7.5 Device interfaces

| Interface | Use | Handling |
|---|---|---|
| **Camera** (`expo-camera`) | QR reading | Permission requested in context (SCN-SCAN-01); granted / denied / blocked / unavailable all designed; one preview at a time; released on blur |
| **Torch** | Dark corridors | Toggle; absent on devices without one — hide the control, don't fail |
| **Haptics** (`expo-haptics`) | Verdict feedback | Setting; silently skipped where unsupported |
| **Audio** (`expo-audio`) | Optional beep | Setting; respects the device's silent mode |
| **Photo library / camera roll** (`expo-image-picker`) | Avatar | Permission in context, with a denied state |
| **Network state** (`netinfo`) | Offline banner, queue flush | SCN-GEN-05 |
| **Keep awake** (`expo-keep-awake`) | Screen stays on while scanning | Setting, default on; released on blur |
| Not used | Location, contacts, notifications, Bluetooth, biometrics (V1) | No permission is requested that the product does not need |

### 7.6 What the backend must add (hand-off list)

> The Website owns the backend (`../SYSTEM.md`). None of this exists yet; it is the Scanner app's dependency, and the mock in §7.7 implements it meanwhile.

1. `/api/v1/assistant/auth/*` and `/api/v1/assistant/me*` (§7.3) with argon2id passwords, refresh-token rotation and the device table (SDR-04).
2. `/api/v1/checkin/active`, `/roster`, `/manual`, `/undo`, `/sync` (§7.3) — in addition to `verify` and `confirm`, which Website FR-INT-01/02 already specify.
3. Reason codes marked `*` in §7.4.
4. Schema additions SDR-01…SDR-06.
5. Dashboard side (its own phase): **Issue activation code** and **Devices / revoke** on the assistant card, closing DSH-ASS-05; `source = SCANNER` check-ins already appear in the roster (DSH-ATT-04).
6. Rate limits: login 10/phone/h and 30/IP/h; activation 5/phone/h; check-in 120/assistant/h (a busy door is ~40).

### 7.7 Mock transport (development and tests)

| ID | Requirement |
|---|---|
| SMK-01 | A mock transport inside the API client (an axios adapter), enabled only when `EXPO_PUBLIC_API_MOCKING=true`, implements **every endpoint in §7.3** with the same paths, payloads, status codes and error codes. (MSW is not used: it is fragile under React Native's Hermes/fetch stack — SD-013.) |
| SMK-02 | The mock database is seeded from `DUMMY_DATA.md`, which reuses the Website/Dashboard placeholder data (same instructor, courses, sessions, students) with a **deterministic seed**, so screenshots and tests are stable. |
| SMK-03 | A **dev panel** (long-press the Home title in dev builds only) can move the mock clock: window closed-before, opening soon, open, closed-after; and can force two simultaneous open meetings. This is how SBR-02/03 and SCN-HOME-06/07 are demonstrated without waiting for a real evening. |
| SMK-04 | Mock latency 150–400 ms; `?mockError=500`-equivalent switch; a forced-offline switch. |
| SMK-05 | Mock credentials: phone `01000000001` password `scanner-demo` (activated), phone `01000000002` with activation code `K7P2QX9M` (needs activation), phone `01000000003` (deactivated → `ASSISTANT_INACTIVE`). Documented in the README, mock-only. |
| SMK-06 | Mock code must be **absent from release builds** (verified in the S10 checks by grepping the bundle for `scanner-demo`). |

---

## 8. Non-functional requirements

### 8.1 Performance (SNFR-PERF)

| ID | Requirement |
|---|---|
| SNFR-PERF-01 | Cold start to Home (with a valid session, warm network) ≤ **2.5 s** on a mid-range Android (Snapdragon 6-series class). |
| SNFR-PERF-02 | Camera ready (from tapping Scan to a live preview) ≤ **1.2 s**; the screen must show the viewfinder frame immediately, not a blank black box. |
| SNFR-PERF-03 | **Scan to verdict ≤ 1.0 s p95** on 4G (decode ≤ 300 ms + request ≤ 700 ms). Door throughput target: **≥ 12 students per minute per phone**. |
| SNFR-PERF-04 | The roster renders 200 rows at 60 fps (`FlatList`, stable keys, no re-render on search keystrokes beyond the list body). |
| SNFR-PERF-05 | Continuous scanning for 30 minutes must not raise device temperature to throttling or drain more than ~15 % battery; the camera is released whenever the screen is not focused. |
| SNFR-PERF-06 | Memoisation (`memo`, `useMemo`, `useCallback`) is applied only where a measured re-render problem exists — never by default. |
| SNFR-PERF-07 | Android release APK ≤ 40 MB; no unused font weights, no unused icon sets, no mock data. |

### 8.2 Security (SNFR-SEC)

| ID | Requirement |
|---|---|
| SNFR-SEC-01 | The app is an **untrusted client**. Every authorisation and business rule (§5) is enforced server-side; the UI hiding an action is never the only protection. |
| SNFR-SEC-02 | Tokens in `expo-secure-store` (Android Keystore / iOS Keychain), two separate short keys, `WHEN_UNLOCKED_THIS_DEVICE_ONLY`, excluded from Android Auto Backup. **Never** `AsyncStorage`, never Redux persistence, never a log. |
| SNFR-SEC-03 | Access token 15 min, refresh token 60 days with rotation and replay detection (SBR-15). Password change, phone change and deactivation take effect on the next request at the latest. |
| SNFR-SEC-04 | No secret of any kind in the app, in `EXPO_PUBLIC_*` variables, or in the repository — `EXPO_PUBLIC_*` values ship inside the bundle and are readable by anyone with the APK. The HMAC secret in particular never leaves the server (SC-05). |
| SNFR-SEC-05 | HTTPS only; no certificate-validation bypass in any build; no `http://` endpoint outside the local development host. |
| SNFR-SEC-06 | QR payloads contain no student data (Website FR-TKT-02) and the app never logs a payload. |
| SNFR-SEC-07 | `expo-camera` permission is requested in context and never at launch; no permission is declared in the manifest that the product does not use. |
| SNFR-SEC-08 | Release builds have JS minified, source maps uploaded out-of-band (not bundled), `console.*` stripped, and dev/mock code tree-shaken out. |
| SNFR-SEC-09 | Screenshot/recording of the scan screen is allowed (assistants need to send the owner evidence); the roster is **not** protected either — but neither screen shows anything that is useful without an account. |

### 8.3 Privacy (SNFR-PRIV)

| ID | Requirement |
|---|---|
| SNFR-PRIV-01 | The app shows the **minimum** a door needs: name, department, booking reference, phone, attendance. It never shows email, amount paid, payment status, other sessions, or any other student's data in a verdict. |
| SNFR-PRIV-02 | No student data in logs, crash reports, analytics or diagnostics. "Copy diagnostics" (SCN-PRO-08) carries only device and app facts. |
| SNFR-PRIV-03 | **No student data is written to device storage** (§6.4). The offline queue stores opaque payloads and ids only. |
| SNFR-PRIV-04 | No analytics or third-party SDK in V1. If crash reporting is added later it must scrub PII and be named in the centre's privacy policy. |
| SNFR-PRIV-05 | Egypt PDPL (Law 151/2020, regulations effective 1 Nov 2025) accountability: every check-in, activation, sign-in and undo is audited server-side (SDR-06), and an assistant's access is revocable immediately (SBR-01). |

### 8.4 Accessibility (SNFR-A11Y)

| ID | Requirement |
|---|---|
| SNFR-A11Y-01 | Every interactive element has an `accessibilityLabel`, a `accessibilityRole` and, where the effect is not obvious, a hint. Icon-only controls (torch, close, back) always have labels. |
| SNFR-A11Y-02 | A verdict is conveyed by **shape + word + colour**, never colour alone, and is announced in a live region (`accessibilityLiveRegion` / `AccessibilityInfo.announceForAccessibility`). |
| SNFR-A11Y-03 | Contrast ≥ 4.5:1 for text and ≥ 3:1 for UI boundaries, in both the paper and the dark scan surfaces. |
| SNFR-A11Y-04 | Touch targets ≥ 48×48 px; spacing prevents mis-taps next to destructive actions. |
| SNFR-A11Y-05 | Layouts tolerate OS font scaling to 130 % without clipping or overlap; the verdict card and tab labels are checked at that size. |
| SNFR-A11Y-06 | A check-in is completable **without the camera** (Students tab) so the flow works with VoiceOver/TalkBack (SCN-SCAN-16). |
| SNFR-A11Y-07 | Reduced-motion removes movement and keeps fades ≤ 100 ms. |

### 8.5 Internationalisation (SNFR-I18N)

| ID | Requirement |
|---|---|
| SNFR-I18N-01 | Arabic (`ar-EG`) default and English (`en`), both complete; no hard-coded string (SCN-GEN-02). |
| SNFR-I18N-02 | Layout direction from the locale, using logical styles only; directional icons mirrored. Switching language reloads the app (SCN-GEN-03). |
| SNFR-I18N-03 | Dates and times formatted in `Africa/Cairo` with Latin digits in both locales; durations in words ("1 h 42 m" / "ساعة و42 دقيقة"). |
| SNFR-I18N-04 | ICU plurals for every count (Arabic: zero/one/two/few/many/other). |
| SNFR-I18N-05 | Arabic text is tested with real long names; Latin fragments (references, phones, course codes) isolated with `dir="ltr"`. |

### 8.6 Reliability (SNFR-REL)

| ID | Requirement |
|---|---|
| SNFR-REL-01 | A request timeout, a 5xx or a dropped connection on the check-in path never leaves the UI ambiguous: the verdict sheet shows "Couldn't reach the server" with **Retry** (same `clientScanId`, so a retry cannot double-record — SBR-07). |
| SNFR-REL-02 | The app recovers from backgrounding, screen lock, an incoming call and loss of the camera without a restart; returning to Scan re-acquires the camera and re-validates the window. |
| SNFR-REL-03 | A token refresh during a scan does not lose the scan: the request is retried after refresh with the same idempotency key. |
| SNFR-REL-04 | No crash on: permission denied mid-session, camera taken by another app, the active meeting being deleted server-side, an empty roster, a 10 000-character QR payload, or a malformed API response (every response is parsed defensively). |
| SNFR-REL-05 | The paper fallback is documented in Help: if the app cannot work, the Dashboard's printed roster is used and attendance is entered later from the Dashboard. |

### 8.7 Maintainability & testing (SNFR-MNT)

| ID | Requirement |
|---|---|
| SNFR-MNT-01 | TypeScript `strict`; no `any` without a comment naming the reason; domain types derived from the platform model, API payload types kept separate from UI models where they differ. |
| SNFR-MNT-02 | Feature-first structure (`BOILERPLATE_AUDIT` §6); generic components never import from `features/`; a feature never reaches into another feature's internals. |
| SNFR-MNT-03 | All business-rule helpers (window state, verdict mapping, attendance wording, phone normalisation, payload shape) are **pure functions in `src/domain/` with unit tests** — never inline in a component. |
| SNFR-MNT-04 | All server state goes through RTK Query with precise tag invalidation. No `useEffect` fetching. No second data library. |
| SNFR-MNT-05 | Tests: unit (domain, formatters, queue), component (each screen's states, each form's validation and server-error mapping) with Jest + `@testing-library/react-native` against the mock transport; device e2e (Maestro) for the SAC flows. |
| SNFR-MNT-06 | `npm run typecheck`, `npm run lint` and `npm test` must pass before any phase is marked done; ESLint forbids raw hex colours outside the token file. |
| SNFR-MNT-07 | Every new dependency needs a one-line justification in `DECISIONS.md`. |

---

## 9. Acceptance criteria for critical flows

| ID | Flow | Criteria |
|---|---|---|
| SAC-01 | **Activate and sign in** | A new assistant with activation code `K7P2QX9M` enters their phone and the code, sets a valid password, and lands on Home. A wrong code shows a field error and the remaining attempts; a sixth attempt is locked for an hour. Re-using the code afterwards fails. Killing and reopening the app lands on Home without re-typing anything. |
| SAC-02 | **Window closed** | Before `startsAt − 60 min` the Scan tab is disabled, Home states when the window opens with a live countdown, and setting the device clock forward by two hours changes the countdown display but still does not let a scan be recorded (`WINDOW_CLOSED`). |
| SAC-03 | **Happy-path admission** | With the window open, scanning a valid paid ticket for this session shows **Admitted** with the student's name in ≤ 1 s, fires a haptic, auto-dismisses in 2.5 s, increments arrived/expected, moves the student to "Arrived HH:MM" in the roster, and appears in the Dashboard's session roster. |
| SAC-04 | **Second scan of the same ticket** | Scanning the same ticket again shows **Already checked in** with the original time and the assistant's name, creates no second record, and does not change the count. The same holds when the first scan came from the other assistant's phone within the same minute. |
| SAC-05 | **Rejections** | Each of `INVALID_SIGNATURE`, `NOT_FOUND`, `NOT_PAID`, `CANCELLED`, `EXPIRED`, `WRONG_SESSION`, `NO_MEETING_TODAY` shows the red verdict with its plain-Arabic sentence; `WRONG_SESSION` names the correct course and time. A non-ticket QR (any random code) is rejected on-device with no network request. |
| SAC-06 | **Manual check-in** | A student whose phone is dead is found by typing three letters of their name or the last four characters of their reference, checked in from the sheet, and the record is indistinguishable from a scan in the Dashboard except for `method = MANUAL`. |
| SAC-07 | **Undo** | Within 5 minutes the assistant undoes their own check-in; the count decreases and the row returns to "Not yet". After 5 minutes, or for another assistant's check-in, the action is unavailable with the reason given. |
| SAC-08 | **Two open doors** | With two meetings open, Home asks which door; the chosen one is shown and used for every scan; a ticket for the other meeting is rejected with `WRONG_SESSION` naming it; changing the door switches the roster. |
| SAC-09 | **Offline** | Switching to airplane mode shows the offline banner within 2 s; V1 blocks scanning with a clear state and the roster/paper fallback. With S9: scans are queued and labelled "Queued — not verified", reconnecting flushes them, and the sync report lists every outcome including rejections. |
| SAC-10 | **Deactivation** | The owner deactivates the assistant in the Dashboard; the next request on the phone returns `ASSISTANT_INACTIVE`, the device signs out immediately, every cache is cleared, and the sign-in screen explains why. |
| SAC-11 | **Profile** | Email and avatar change and persist; changing the phone requires the current password and, with a number already used by another assistant, shows a field error; changing the password signs other devices out. The name field cannot be edited. |
| SAC-12 | **Permissions** | Denying camera permission shows the explanation and a path to Settings, and the manual roster route still completes a check-in. Revoking permission from OS settings while the app is open is handled on return without a crash. |
| SAC-13 | **Accessibility** | With TalkBack on, an assistant signs in, reads the window state, finds a student and checks them in; every verdict is announced; no control is unlabelled. At 130 % font scale no text is clipped. |
| SAC-14 | **Both languages** | Every screen and every state is correct in Arabic (RTL) and English (LTR) at 360, 390 and 412 px wide; switching language reloads the app and keeps the session. |

---

## 10. Scope boundaries

### 10.1 In scope (V1)

Activation + phone/password sign-in with session restore · Home with the active meeting, server-authoritative window and arrived/expected · continuous QR scanning with verdicts and the full reason-code set · roster with search, filter, student sheet, manual check-in and undo · profile (email, avatar, phone with re-auth, password, settings, help) · Arabic/English, offline detection, the four designed states, accessibility, the mock transport, tests. Offline queue as a separately phased **Should** (S9).

### 10.2 Out of scope (V1)

| Item | Why / when |
|---|---|
| Any Dashboard capability (courses, payments, exports, other sessions, other assistants) | The owner's app (Dashboard DBR-01) |
| Displaying or issuing tickets | The student's ticket page (Website FR-TKT) |
| Payments, refunds, on-site sales | Never in this app |
| Push notifications ("your door opens in 30 minutes") | Needs a notification service and a consent story — V2 |
| Assistant-to-meeting assignment, shifts, multi-branch rules | Needs a Dashboard feature first (SG14 decided as "any active assistant, any open door" for V1) |
| Student photos, ID checks, badge printing, NFC/wristbands | Not the business model |
| Offline verification of signatures on the device | Would require shipping the HMAC secret (SC-05) |
| Reports, charts, per-assistant statistics | The Dashboard's job; also SG-rejected (gamifying a door) |
| Tablet and landscape layouts, dark mode everywhere, deep links, public store listing | Later, if asked |

---

## 11. Assumptions, dependencies and open questions

### 11.1 Assumptions

| ID | Assumption |
|---|---|
| SA-01 | Every student arrives with a QR code (ticket page, email or screenshot). Those who don't are handled by the manual roster path. |
| SA-02 | Assistants use their own Android phones with a working rear camera, and can install an internally distributed build. |
| SA-03 | The centre has usable mobile data or Wi-Fi at the door most of the time; outages are minutes, not hours. |
| SA-04 | In V1 any active assistant may work any open door (no assignment model) — SG14. |
| SA-05 | A meeting is a single continuous block (one `startsAt`/`endsAt`), so one window per meeting is enough. |
| SA-06 | Students arrive within the window; late arrivals after `endsAt + 30 min` are the owner's decision, recorded from the Dashboard. |
| SA-07 | Activation codes are handed over in person or by WhatsApp by the owner; no SMS gateway exists in the platform. |
| SA-08 | The scanner's load is small: ≤ 3 assistants, ≤ 40 students per meeting, ≤ 4 meetings a week. No scaling work is needed. |

### 11.2 Dependencies

| ID | Dependency |
|---|---|
| SD-DEP-01 | **Website Phase 8** (database + booking backend) must exist before real tickets exist. Until then: the mock transport (§7.7). |
| SD-DEP-02 | The check-in and assistant APIs in §7.6 must be built by the backend; the Scanner's S11 is the only phase that depends on them. |
| SD-DEP-03 | The Dashboard must add "Issue activation code" and device revocation (DSH-ASS-05) before real assistants can be onboarded. |
| SD-DEP-04 | An **Expo account and EAS builds** are required from **S10** — for the config plugin's permission copy, the branded icon and splash, honest performance numbers, and installing the app on the assistants' phones. S1–S9 need only Expo Go on a physical Android phone. An Apple account is needed only if iOS is in scope for V1 (SQ-05). |
| SD-DEP-05 | ~~Alexandria and IBM Plex Sans Arabic **TTF** files must be obtained~~ — **closed in S0**: six static TTFs are in `assets/fonts/brand/` with their licences (the Website's woff2 files cannot be reused; see `assets/fonts/brand/README.md`). |

### 11.3 Open questions for the client

| ID | Question | Default used until answered |
|---|---|---|
| SQ-01 | How does the door work today — one assistant or two, and what happens when a student has no ticket? | Two phones, manual roster fallback |
| SQ-02 | Is 60 minutes before / 30 minutes after the right scan window? | Yes, and configurable (SDR-03) |
| SQ-03 | Should an assistant see the student's phone number? | Yes — they need to call a student who is outside; email and amounts are hidden |
| SQ-04 | Should an assistant be able to undo their own mistake, or must the owner do it? | Yes, within 5 minutes, audited (SBR-08) |
| SQ-05 | Android only for V1, or iOS too? | **Android first**; iOS built from the same codebase when an Apple account exists |
| SQ-06 | English needed at all for assistants, or Arabic only? | Both built; Arabic default |
| SQ-07 | Who hands out activation codes, and over which channel? | The owner, in person or by WhatsApp |
| SQ-08 | Is the offline queue wanted for V1, or is the paper roster an acceptable fallback? | Block in V1, queue in S9 if the client wants it |

---

## 12. Traceability

| Platform requirement | Scanner requirement |
|---|---|
| Website FR-INT-01 (verify + reason codes) | SCN-SCAN-06/08, §7.3, §7.4 |
| Website FR-INT-02 (confirm, already-checked-in) | SCN-SCAN-06/07, SBR-06/07 |
| Website FR-INT-03 (staff identity, rate limits) | SCN-AUTH-01…11, §7.6 ¶6 — **closed by this SRS** |
| Website FR-INT-05 (frozen algorithm and codes) | SC-04, §7.4 (additions marked and flagged) |
| Website FR-TKT-02 (QR payload) | SCN-SCAN-05, SNFR-SEC-06 |
| Website BR-10 (one check-in per meeting) | SBR-06, SAC-04 |
| Website BR-15 (ticket USED/EXPIRED) | §7.4 rows 8, 11 |
| Website DR-16 (CheckIn) | SDR-01 |
| Website DR-18 (SiteSettings) | SDR-03 |
| Dashboard DSH-ASS-01/03 (assistant status, deactivation) | SBR-01, SAC-10 |
| Dashboard DSH-ASS-05 (invite to the Scanner app) | SCN-AUTH-02, SDR-05, §7.6 ¶5 — **closed by this SRS** |
| Dashboard DSH-ATT-01/02 (attendance grid and wording) | SCN-STU-02, §6.3 |
| Dashboard DSH-ATT-03 (manual check-in, undo) | SCN-STU-07, SBR-08/09 |
| Dashboard DSH-ATT-04 (scanner check-ins appear live) | SCN-SCAN-06, SAC-03 |
| Dashboard DBR-01 (admin API forbidden to assistants) | SC-03, §7.3 |
| Dashboard DBR-13 (60-minute manual check-in window) | SBR-02 |
| Dashboard DBR-14 (phone unique among assistants) | SCN-AUTH-01, SCN-PRO-03 |
| Dashboard DR-16a (`source`, `undoneAt`) | SDR-01, SBR-08 |
| Dashboard DR-21 (Assistant) | SDR-02, SDR-04, SDR-05 |
| Dashboard DR-22 (AuditLog) | SDR-06, SNFR-PRIV-05 |

---

## 13. Appendices

### 13.1 The door, end to end

```mermaid
sequenceDiagram
    participant St as Student
    participant As as Assistant (app)
    participant API as Backend
    participant DB as PostgreSQL
    participant Dash as Dashboard

    Note over As,API: 09:00 — window opens (10:00 start − 60 min)
    As->>API: GET /checkin/active
    API-->>As: meeting, window OPEN, 0 of 13 arrived, serverTime
    St->>As: shows QR (TKT1.{ticketId}.{sig})
    As->>As: shape check (no network if it fails)
    As->>API: POST /checkin/confirm {payload, meetingId, clientScanId}
    API->>API: HMAC verify · PAID? · ticket VALID? · session owns meeting? · window open? · assistant active?
    API->>DB: INSERT CheckIn (unique ticketId+meetingId)
    API-->>As: VALID + {student, course, meeting, 1 of 4 attended}
    As->>As: haptic + green "مسموح" + count 1 of 13
    Note over Dash: the row turns ✓ within 30 s (DSH-ATT-04)
    St->>As: shows the same QR again
    As->>API: POST /checkin/confirm (new clientScanId)
    API-->>As: ALREADY_CHECKED_IN + first time + assistant name
```

### 13.2 Scan-window state machine

```mermaid
stateDiagram-v2
    [*] --> NoMeeting: nothing scheduled
    NoMeeting --> OpensIn: a meeting is scheduled
    OpensIn --> Open: now ≥ startsAt − 60 min
    Open --> Closed: now > endsAt + 30 min
    Closed --> OpensIn: the next meeting approaches
    Open --> Closed: session cancelled / meeting deleted
    note right of Open
        Scan tab enabled.
        Check-ins accepted.
        Server decides; the client only displays.
    end note
```

### 13.3 Verdict states as the assistant sees them

```
┌──────────────────────────────┐  ┌──────────────────────────────┐  ┌──────────────────────────────┐
│  ✓  مسموح                    │  │  ⟳  تم مسبقًا                 │  │  ✕  مرفوض                    │
│  ────────────────────────    │  │  ────────────────────────    │  │  ────────────────────────    │
│  عمر عادل فتحي               │  │  مريم هاني يوسف              │  │  باب خطأ                     │
│  مدني · KM-2610-7QX4PD       │  │  سُجِّل ١٠:٠١ بواسطة سارة      │  │  هذه التذكرة لدورة ECP 203   │
│  اللقاء ٢ من ٤               │  │  اللقاء ٢ من ٤               │  │  الثلاثاء ٢٧ أكتوبر ٦:٠٠ م   │
│  يختفي تلقائيًا              │  │  [ تم ]                      │  │  [ تم ]                      │
└──────────────────────────────┘  └──────────────────────────────┘  └──────────────────────────────┘
      green · success tone              amber · warning tone              red · danger tone
      shape + word + colour             never colour alone                reason in plain words
```

### 13.4 Definition of Done (per feature)

A feature is done only when **all** of the following hold:

- [ ] The behaviour matches its SCN-/SBR- requirements, cited by ID in the commit and in `PROGRESS.md`.
- [ ] Loading, empty, error, permission and offline states exist and were seen on a device.
- [ ] Both languages correct at 360 / 390 / 412 px, and at 130 % font scale.
- [ ] Accessibility: labels, roles, announcements, 48 px targets, contrast, no colour-only meaning.
- [ ] Business rules live in tested pure functions, not components.
- [ ] Server state in RTK Query with correct tags; no `useEffect` fetching.
- [ ] No student data in storage, logs or diagnostics; no secret in the bundle.
- [ ] `npm run typecheck`, `npm run lint`, `npm test` pass; the relevant Maestro flow passes on a device.
- [ ] Decisions and assumptions appended to `DECISIONS.md`; traceability row updated.
