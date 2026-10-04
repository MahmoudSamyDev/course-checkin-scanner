# Market Research & Gap Analysis — Assistant Scanner app

| Item | Value |
|---|---|
| Phase | S2 — Market research |
| Date | 2026-10-04 |
| Method | Desk research of door/check-in apps (Eventbrite Organizer, Luma check-in staff, InEvent, Ticket Tailor, checkoutpage round-up), offline-QR engineering write-ups, Scandit's scanner-usability guidance, Expo SDK 54 camera/secure-store references, Egyptian education-centre attendance systems (from the Dashboard's own research), plus the platform's existing docs |
| Output | Gaps SG1–SG14, decided into the SRS/PRD; design implications for `DESIGN_SYSTEM.md` |

> Limits: desk research, no field observation. The centre's real door procedure — who stands where, whether one phone or three, what happens today when a student has no ticket — is open question SQ-01 and should be checked with the client before S6.

---

## 1. The job, in one paragraph

A course meeting starts at 18:00 in a rented classroom in Dokki. Between 17:40 and 18:10 roughly two dozen students arrive at once, most on 4G in a building with thick walls, each holding a QR code on a phone screen (some printed, some a screenshot, some a WhatsApp forward). One or two assistants stand at the door with their own phones. Their entire job is: **let in the people who paid for this meeting, keep out everyone else, and do it fast enough that nobody queues.** They are not administrators, they do not need numbers, and they will use this app for perhaps 30 minutes, 2–3 evenings a week.

That constrains the product more than any feature list: **two taps per student, one screen, no reading.**

---

## 2. Who uses it, and when

| User | Device | Moments that matter |
|---|---|---|
| **Assistant** (1–2 per meeting) | Own Android phone, mid-range, Arabic UI, one hand, standing | The 20 minutes before the meeting starts · a student whose screenshot won't scan · a student who says "I paid" and isn't on the list · the phone's battery at 14% |
| **Engineer (owner)** | — | Doesn't use this app. He sees the result in the Dashboard (`DSH-ATT-04`, check-ins appear live on the session page) |
| **Student** | Own phone | Shows the QR from the ticket page or the confirmation email. Never installs anything |

**Implication:** this is a **single-purpose tool used under time pressure in poor light with cold hands**, not a mini-dashboard. Every design decision below is downstream of that sentence.

---

## 3. Reference products

| Product | What they do well | What we borrow | What we skip |
|---|---|---|---|
| **Eventbrite Organizer** | Camera QR scan; **attendee search by name/email for manual check-in** when a ticket is missing; multiple devices scanning at once with automatic sync so nobody is admitted twice; live "arrived vs pending" count | The **manual roster check-in fallback** (SG2) — the single most-requested door feature; multi-device duplicate safety enforced **server-side** (SG5); an arrived/expected count on Home | On-site ticket sales, Tap to Pay, badge printing, analytics |
| **Luma — "check-in staff" role** | A deliberately crippled role: scan, check in, and view the guest list for *this* event. Cannot download data, edit the event, see financials or message guests | The **permission shape of our whole app** (SG4): an assistant sees today's roster and nothing else. No amounts, no email, no other sessions, no exports | Manager features, invitations, public listings |
| **InEvent / Ticket Tailor door apps** | "Any smartphone becomes a scanner"; continuous scanning without tapping between students; large unmistakable success/failure feedback | **Continuous scan with a result sheet** over a live camera, instead of a modal that stops the camera (SG7) | Kiosks, badge printing, session-based room counting |
| **Offline-QR engineering practice** (dev.to "Designing event QR check-in that works when the venue's Wi-Fi doesn't") | Signed payloads verified locally; **online-first with graceful degradation**; local queue + sync before the gates open; names the real trade-off — during an outage you either accept passbacks or stop the door | **Online-first, bounded queue** (SG3). We do *not* ship the HMAC secret to verify offline — the queue stores the payload and says so honestly ("queued, not verified") | Pre-downloading the full ticket set to the device; mesh sync between phones |
| **Scandit scanner-usability guidance** | Viewfinder sized to the code, not the screen; feedback within ~200 ms; torch available because venues are dark; avoid asking the user to aim precisely | Viewfinder frame + **torch button as a first-class control** (SG9); haptic + optional sound because a corridor is loud and the screen is being held at waist height | A commercial scanning SDK (expo-camera is sufficient for QR) |
| **Egyptian centre systems** (Khamsat/Mostaql listings: "barcode attendance", "QR attendance linked to WhatsApp") | Confirms the model the client already expects: a phone at the door, per-session rosters, assistants who mark attendance | Confirms the 3-app split and the Arabic-first, phone-login expectation (centre staff rarely have work email) | Parent accounts, grades, monthly subscriptions |

---

## 4. Platform constraints found in research (they shape the SRS, not just the code)

| Finding | Source | Consequence |
|---|---|---|
| `expo-camera` on **iOS scans QR only** (other symbologies are Android-only) | Expo SDK 54 camera reference | Harmless: our payload is QR. Recorded so nobody "adds barcode support" later |
| Only **one camera preview can be active at a time**; on Android the code should fill most of the frame | same | The Scan tab must **unmount the camera** when the tab loses focus or the window closes — also the battery fix |
| `expo-camera` is **included in Expo Go**, barcode scanning included; a build is needed only for native config (the plugin's permission strings, icon, splash, scheme), representative performance, and distribution | Expo SDK 54 camera reference ("Included in Expo Go" badge) | Develop the scan flow in Expo Go from S6. The EAS build belongs to **S10** (release, performance, permission copy) and **S11** (the assistants' phones) — it is not a gate on building the feature |
| `expo-secure-store` values are unreliable **above ~2048 bytes**; Android uses SharedPreferences encrypted with the Keystore | Expo SDK 54 SecureStore reference | Store access and refresh tokens as **two small keys**, never one JSON blob containing the profile |
| The **device clock is user-settable** and is routinely spoofed in attendance apps (a whole product category exists to detect it) | ByteHide / Talsec clock-tampering docs, Ionic forum thread | The scan window must be decided by the **server**; the client keeps a server-time offset for the countdown only (SG6). A phone with the wrong date must never open a door |
| Android **Auto Backup** must exclude secure-store data | Expo docs | Default config already handles it; verify in the S2 build |

---

## 5. Gap analysis — the brief vs. what a door actually needs

The brief: login, Home (current session summary), Scan tab (enabled only during the lesson), Students tab (registered students + attendance status), Profile tab (edit phone/email/avatar; name locked; no registration).

| # | Gap | Why it matters | Decision |
|---|---|---|---|
| SG1 | **"The lesson" is a *meeting*, not a course or a session** | A session (DR-09) runs 4 meetings (DR-10). Check-ins are recorded per `(ticket, meeting)` (DR-16, BR-10). "Current session" without a meeting is ambiguous and would break the unique constraint | **Must.** The app's unit of work is the **active meeting**; Home shows its session for context (SCN-HOME-01) |
| SG2 | **Manual check-in from the roster** | Dead phone battery, a screenshot that won't scan, a student who booked with a friend's phone. Every reference product has it; without it the door stalls and the assistant phones the owner | **Must.** From the Students tab and the student sheet; needs a new endpoint (assistants cannot call the Dashboard's `/admin/checkins`, DBR-01) |
| SG3 | **Network loss at the door** | A classroom in a basement on 4G. The brief assumes connectivity | **Must** (detect + explain + block, with the Dashboard's printed roster as the paper fallback, Dashboard SG5) · **Should** (bounded offline queue, phase S9, honest "not yet verified" state) |
| SG4 | **What an assistant may see** | The brief says "students data". Students are real people with phones, emails and payments. Luma's staff role is the right answer | **Must.** Name, department, booking reference, phone (needed to call the student), attendance. **Never** amount paid, payment status or email (SNFR-PRIV-01) |
| SG5 | **Two assistants, two phones, one student** | Both scan the same student in the same 3 seconds | **Must.** The server is the only arbiter: `(ticketId, meetingId)` is unique (DR-16); the second scan returns `ALREADY_CHECKED_IN` **with the first time and the assistant's name** so the door staff understand instead of arguing |
| SG6 | **Who decides the window is open?** | The brief says scanning is enabled only during the lesson. A client-side check is a setting away from being bypassed | **Must.** Server-authoritative window, client countdown from server time (§4) |
| SG7 | **Scan rhythm** | A modal per student, dismissed by hand, halves throughput and kills the camera | **Must.** Continuous scanning, result as a bottom sheet over a live camera, auto-dismiss after 2.5 s on success, stays until dismissed on failure |
| SG8 | **Wrong-session tickets** | The centre runs two courses the same evening in two rooms. A valid, paid, unused ticket at the wrong door is the most likely real-world rejection | **Must.** New reason code `WRONG_SESSION` with the correct course and time shown, so the assistant can redirect the student instead of turning them away |
| SG9 | **Dark corridors, glare, cracked screens** | Research is unanimous: torch is not a nice-to-have | **Must.** Torch toggle on the scan screen; viewfinder frame; 4 s "having trouble?" hint that offers the manual path |
| SG10 | **Undo a mistaken check-in** | The assistant scans the wrong student, or admits someone who then leaves. The Dashboard has undo (DSH-ATT-03) but the owner isn't at the door | **Should.** Undo is allowed **only for a check-in this assistant made, within 5 minutes**, and is audited. Anything older goes to the owner |
| SG11 | **Arrived / expected count** | The owner's first question by WhatsApp is "how many came?". The assistant should answer from Home without being asked | **Must.** Home shows "8 of 13 arrived" with the remaining count — the only number in the app |
| SG12 | **Credentials with no email** | Centre assistants may have no work email; the Dashboard makes `email` optional and `phoneE164` required and unique | **Must.** Login identity is the **phone**; activation by a one-time code issued in the Dashboard. This closes Dashboard DSH-ASS-05 |
| SG13 | **A deactivated assistant** | Someone leaves mid-term. Their phone still holds a refresh token | **Must.** Every request checks `isActive`; `ASSISTANT_INACTIVE` signs the device out immediately and clears the cache (Dashboard DSH-ASS-03) |
| SG14 | Multiple meetings open at the same moment | Two rooms, two courses, overlapping windows | **Must.** Home asks which door the assistant is on; the choice is attached to every scan |
| — | Push notifications, on-site payment, badge printing, QR *display*, reports, student messaging, multi-branch assignment rules | Out of scope — the owner's Dashboard or the student's ticket page own these | **Won't (V1)**, SRS §10.2 |

---

## 6. Design implications

1. **One screen does the work.** Scan is the app. Home exists to answer "am I at the right door and is it open?"; Students exists for the fallback; Profile is housekeeping. Resist turning Home into a dashboard — the owner already has one.
2. **The verdict must be readable at arm's length, in sunlight, in under 200 ms.** That means a full-width card with a large Arabic word (`مسموح` / `تم مسبقًا` / `مرفوض`), a shape *and* a colour, the student's name beneath it, and nothing else. Never colour alone (the assistant may be colour-blind; the screen may be in direct sun).
3. **The scan surface is dark, the rest of the app is paper.** Camera UI on a white sheet is unusable; a dark app on a drafting-paper platform is off-brand. So: `ink`-dark scan screen with the brand's safety yellow for the one action, paper-white everywhere else.
4. **Mobile conventions, not web ones.** Bottom tabs, bottom sheets, pull-to-refresh, native back, 48 px minimum targets, `KeyboardAvoidingView` on both forms. No tables, no breadcrumbs, no hover states, no sidebar.
5. **State before polish.** Four states carry this product: *window closed*, *window open*, *offline*, *not permitted (camera)*. Each gets a designed screen with a next action — never a spinner and never a bare error.
6. **Rejected after review:** a dark-mode-everywhere "security/tech" look (off-brand, and the roster is a reading surface); animated scanning laser lines (decoration that costs frames on a mid-range phone); a map of the centre; a leaderboard of scans per assistant (gamifying a door is grim and invites gaming); storing the roster encrypted on the device for offline verification (student PII at rest on a personal phone for a 30-minute benefit — SNFR-PRIV-03 forbids it).

---

## Sources

- [Eventbrite — Event check-in app & QR scanning](https://www.eventbrite.com/features/check-in-app/) · [How to check in attendees with Eventbrite Organizer](https://www.eventbrite.com/help/en-us/articles/741083/)
- [Luma / event check-in app comparison round-up](https://checkoutpage.com/blog/event-check-in-app) · [InEvent — ticket scanning app](https://inevent.com/en/products/ticket-scanning-app-ios-android.php)
- [Designing event QR check-in that works when the venue's Wi-Fi doesn't](https://dev.to/animesh_gupta_705a19fc6f8/designing-event-qr-check-in-that-works-when-the-venues-wi-fi-doesnt-i1l)
- [Scandit — best practices for scanner usability](https://docs.scandit.com/data-capture-sdk/ios/best-practices-for-usability.html)
- [Expo SDK 54 — Camera](https://docs.expo.dev/versions/v54.0.0/sdk/camera/) · [Expo SDK 54 — SecureStore](https://docs.expo.dev/versions/v54.0.0/sdk/securestore/)
- [ByteHide — clock-tampering detection](https://docs.bytehide.com/platforms/android/products/monitor/protections/clock-tampering) · [Talsec — time-spoofing detection](https://docs.talsec.app/freerasp/wiki/threat-detection/time-spoofing-detection)
- Platform documents: `../Website/docs/SRS.md` (§4.8, §4.12, §6, BR-01…20) · `../Dashboard/docs/SRS.md` (§4.8, §4.9, §7.2) · `../Dashboard/docs/MARKET_RESEARCH.md` (Egyptian centre systems, Egypt PDPL) · `../SYSTEM.md`
