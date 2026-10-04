# Product Requirements Document (PRD)

## Engineer Course Platform — Assistant Scanner app (mobile), Version 1

| Item | Value |
|---|---|
| Document | Scanner app PRD v1.0 |
| Date | 2026-10-04 |
| Status | Draft for product-owner review (phase S3) |
| Companion | `SRS.md` wins on **behaviour**; this PRD wins on **scope and priority** |
| Platform | `../SYSTEM.md` — app 3 of 3 (Website · Dashboard · **Scanner**) |

---

## 1. Problem

The platform can sell a seat and issue a QR ticket, and the Dashboard can show who booked. But at the classroom door there is nothing: the assistant has a printed list and a pen. That means the centre cannot reliably answer three questions the whole business depends on —

1. **Did this person pay for *this* meeting?** A printed list cannot catch a forwarded screenshot, a cancelled booking, a refunded seat, or a ticket for the other course running next door.
2. **Who actually attended?** Attendance is the only proof the service was delivered, and the only basis for follow-up, certificates and repeat sales. On paper it is illegible and never gets typed up.
3. **Did we let someone in twice?** Paper cannot stop one ticket admitting three friends.

The QR code already exists on every ticket (Website FR-TKT-02). Nothing reads it yet.

## 2. What we are building

A single-purpose Android/iOS app for centre assistants. It knows which meeting is running right now, it reads the ticket, it says yes or no in under a second, and it records the attendance — and it refuses to do any of that outside the lesson's time window.

**One sentence:** *the door, as an app.*

## 3. Goals and non-goals

### Goals

| # | Goal | Measure |
|---|---|---|
| G1 | Admit a student in two taps | ≥ 12 students per minute per phone; scan-to-verdict ≤ 1 s p95 (SNFR-PERF-03) |
| G2 | Make an invalid entry impossible from the client side | 100 % of entry decisions made by the server; 0 business rules enforced only in the app (SNFR-SEC-01) |
| G3 | Record attendance automatically | Every admission appears in the Dashboard roster within 30 s (SAC-03) |
| G4 | Work for a non-technical assistant, in Arabic, standing, in a hurry | A new assistant completes their first check-in without instruction (measured in the S12 walkthrough) |
| G5 | Fail safely and legibly | Every failure mode has a designed screen that says what happened and what to do next (SCN-GEN-06) |
| G6 | Give an assistant access to nothing else | No financial data, no other sessions, no exports, no Dashboard (SBR-12) |

### Non-goals

Not an admin tool. Not an LMS. Not a ticketing app for students. Not a reporting product. Not a general-purpose scanner. See SRS §10.2.

## 4. Users

### Persona A — Sara, assistant (primary, the only user)

24, studying architecture, works two evenings a week at the centre for extra income. Android phone, Arabic interface, 4G. She has never used an admin tool. On a course evening she arrives at 17:30, puts her bag down, and from 17:40 to 18:10 there are two dozen people in front of her, several of whom are talking to her while she works. She needs: *is the door open, is this person in, and what do I do about the one who says he paid.*

What breaks her: anything that needs reading; a spinner with no end; a result she has to interpret; a tap she has to repeat; an app that locks her out mid-queue.

### Persona B — Eng. Karim, owner (indirect)

Does not open this app. He wants the attendance in the Dashboard without asking anyone, the ability to hand an assistant access in thirty seconds, and the ability to remove it in five.

### Persona C — Youssef, student (indirect)

Shows a screen. Should never wait, and should never be told "the system is down". If his ticket is for the other course, he wants to be told which room to go to, not turned away.

## 5. User stories

Priority: **M** Must · **S** Should · **C** Could · **L** Later.

| ID | As… | I want… | So that… | Pri | Requirements |
|---|---|---|---|---|---|
| SUS-01 | an assistant | to activate the account the centre created for me with a code | I can start without anyone emailing me a password | M | SCN-AUTH-02 |
| SUS-02 | an assistant | to sign in with my phone number and password and stay signed in | I'm not typing at the door | M | SCN-AUTH-01/04/05 |
| SUS-03 | an assistant | to see at a glance which meeting I'm on and whether scanning is open | I know I'm at the right door | M | SCN-HOME-01/02 |
| SUS-04 | an assistant | to pick which door I'm on when two courses run at once | my scans land on the right meeting | M | SCN-HOME-07, SBR-04 |
| SUS-05 | an assistant | to know how many have arrived and how many are still coming | I can answer the owner without asking him | M | SCN-HOME-03, SCN-SCAN-12 |
| SUS-06 | an assistant | to scan one student after another without tapping between them | the queue keeps moving | M | SCN-SCAN-03/04 |
| SUS-07 | an assistant | an unmistakable green/amber/red result with the student's name | I don't have to read or think | M | SCN-SCAN-07/09 |
| SUS-08 | an assistant | to be told *why* a ticket is refused, in plain Arabic | I can explain it to the student | M | SCN-SCAN-08, §7.4 |
| SUS-09 | an assistant | to be told when a ticket is for another course, with where to go | I can redirect the student instead of arguing | M | SBR-05, `WRONG_SESSION` |
| SUS-10 | an assistant | to see the first check-in time and who did it when a ticket was already used | I can tell a genuine mistake from a passback | M | SBR-06 |
| SUS-11 | an assistant | to find a student in the list and check them in by hand | a dead battery doesn't stop the door | M | SCN-STU-04/06/07 |
| SUS-12 | an assistant | to see who hasn't arrived yet, first in the list | I know who we're waiting for | M | SCN-STU-01/05 |
| SUS-13 | an assistant | to call or WhatsApp a student from their row | I can reach the one standing outside | S | SCN-STU-06 |
| SUS-14 | an assistant | to undo a check-in I just made by mistake | I don't have to phone the owner over a mis-scan | S | SBR-08 |
| SUS-15 | an assistant | to be stopped clearly when scanning isn't open | I don't record attendance on the wrong day | M | SCN-SCAN-13, SCN-NAV-02 |
| SUS-16 | an assistant | to know immediately when the phone has no connection | I switch to the paper list instead of waiting | M | SCN-GEN-05, SCN-SCAN-14 |
| SUS-17 | an assistant | my scans to be sent later if the network drops mid-queue | nobody is turned away during an outage | S | SCN-QUE-01…06 (S9) |
| SUS-18 | an assistant | to turn the torch on | I can read a dim screen in a dark corridor | M | SCN-SCAN-10 |
| SUS-19 | an assistant | to update my phone, email and photo | my details are right without asking the centre | M | SCN-PRO-03/04 |
| SUS-20 | an assistant | to change my password and sign out of other devices | my account is mine | M | SCN-PRO-05/06 |
| SUS-21 | an assistant | the app in Arabic | I can actually use it | M | SCN-GEN-01, SNFR-I18N-* |
| SUS-22 | an assistant | the centre's number one tap away | I can ask when something is wrong | S | SCN-PRO-08 |
| SUS-23 | the owner | to remove an assistant's access instantly | a departing assistant can't open a door | M | SBR-01, SAC-10 |
| SUS-24 | the owner | every admission in the Dashboard automatically | I never type attendance again | M | SAC-03, DSH-ATT-04 |
| SUS-25 | an assistant | to be told my door opened before I look at the app | I'm not late (needs push) | L | §10.2 |

## 6. Priorities — what ships in V1

| Priority | Scope |
|---|---|
| **P0 — the product doesn't exist without it** | Activation + sign-in + session restore · active meeting + server-authoritative window · continuous scan + the three verdicts + the full reason-code set · roster with search and manual check-in · offline detection · Arabic · the four designed states |
| **P1 — V1 target** | Door picker for simultaneous meetings · undo within 5 minutes · recent scans · arrived/expected on the scan screen · profile edits (email, avatar, phone with re-auth, password) · settings · help · English · torch default, sound, haptics |
| **P2 — if the phase fits** | Offline queue + sync report (S9) · biometric unlock · "can't scan?" hint · diagnostics copy |
| **Cut without discussion if a phase slips** | Biometric unlock, diagnostics copy, keep-awake setting, recent-scans list |

Nothing in P0 may be traded for anything in P1 or P2.

## 7. Release plan

| Release | Contents | Who sees it |
|---|---|---|
| **M1 — Shell on the mock** (end of S5) | Boilerplate cleaned and rebranded, design system in code, sign-in and activation working against the mock, 4 tabs with real states | Product owner **review point** |
| **M2 — The door works** (end of S8) | Home, scan, verdicts, roster, manual check-in — fully working against the mock with the dev clock panel | Product owner **review point**; a dry run with a real assistant on fake data |
| **M3 — V1 complete on the mock** (end of S10) | Profile, settings, help, English, offline, accessibility, tests, release build | Internal |
| **M4 — Live** (S11) | Switched to the real API; a first real meeting with the paper roster in reserve | The centre, one meeting, both assistants |
| **M5 — Signed off** (S12) | Independent review, fixes, client walkthrough | Client |

M4 waits on the backend (SD-DEP-01/02) and on the Dashboard's activation-code feature (SD-DEP-03). Everything up to M3 is independent of them.

## 8. Success metrics

| Metric | Target | How it's read |
|---|---|---|
| Scan-to-verdict, p95 | ≤ 1.0 s | Device timing in the S10 performance pass |
| Students admitted per minute per phone | ≥ 12 | Dry run at M2, real meeting at M4 |
| Share of admissions done by scan (vs. manual) | ≥ 90 % | `method` on CheckIn, read in the Dashboard |
| Meetings where the paper roster was needed | 0 after the first month | Owner's report |
| Attendance records typed by hand afterwards | 0 | Dashboard `source = DASHBOARD` count |
| Assistant onboarding time (code → first check-in) | ≤ 3 minutes | Observed at M4 |
| Crash-free sessions | ≥ 99.5 % | Manual reports in V1 (no analytics SDK — SNFR-PRIV-04) |

## 9. Design principles

| # | Principle | In practice |
|---|---|---|
| **MP1** | **One screen does the work.** | Scan is the app. Home answers "right door, open?". Students is the fallback. Profile is housekeeping. Home never becomes a dashboard |
| **MP2** | **The verdict is readable at arm's length.** | Full-width card, one large Arabic word, shape + colour, the name underneath, nothing else. Legible in sunlight, at 130 % font scale, to a colour-blind user |
| **MP3** | **The server decides; the app explains.** | Every rule is enforced remotely. The UI's job is to make the rule understandable *before* it bites — the window gauge exists so "closed" is never a surprise |
| **MP4** | **Native, not a web page in a phone.** | Bottom tabs, bottom sheets, pull-to-refresh, system back, haptics, safe areas. No tables, no breadcrumbs, no hover, no modal-over-modal |
| **MP5** | **Designed failure.** | Window closed, offline, no permission, no meeting, server unreachable — five screens, each with a next action. A spinner is never a state |
| **MP6** | **Minimum data, minimum permissions.** | Name, department, reference, phone, attendance. Camera only, requested in context. Nothing about a student on the device, ever |
| **MP7** | **One brand, three apps.** | The platform's drafting-paper palette, the same type pair, the same safety-yellow single action, the same badge language — adapted for a dark camera surface, not reinvented |
| **MP8** | **Restraint.** | No animation that isn't feedback, no second data library, no UI kit, no chart, no decoration while a state is missing. A door app that feels heavy has failed |

## 10. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Expo Go hides native config and flatters performance | S7 latency and permission copy look fine, then differ in the real app | Scanning is developed in Expo Go (it is bundled there), but the ≤ 1 s target, the 30-minute thermal run and the Arabic permission prompt are only signed off on an EAS build in S10 |
| The backend check-in API arrives late | No real tickets to scan | Contract-first + the mock transport; only S11 depends on it |
| Mock and backend drift apart | Rework at S11 | §7.3 is the single contract; shared types; contract tests in S11 |
| Poor network at the door on the first live evening | Students queue, trust lost | Offline detection + the Dashboard's printed roster in reserve at M4; the queue (S9) if the client wants it |
| QR codes on cracked or dim screens scan badly | Door stalls | Torch, viewfinder sizing, the 4-second manual hint, and the roster path |
| Assistants' phones are too old or too varied | Crashes in the field | Android 8 floor; tested on a low-end device in S10; no native modules beyond camera/secure-store |
| Device clocks are wrong or spoofed | Attendance on the wrong day | Server-authoritative window (SBR-02/03); the client's clock affects nothing but a countdown |
| Scope creep toward "a small dashboard" | Loses MP1 and the privacy model | SRS §10.2 is the fence; assistants see one meeting's roster and nothing else |
| RTL + a dark camera surface regressions | Broken layouts in Arabic | Logical styles only, both languages checked every phase at three widths |
