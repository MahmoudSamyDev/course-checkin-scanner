# Dummy Data & Copy — Scanner app

| Item | Value |
|---|---|
| Phase | S5 — Mock data & contract |
| Date | 2026-10-04 |
| Purpose | The deterministic seed for the mock transport (SRS §7.7) and the Arabic/English copy for every screen and state |
| Shared with | `../Website/docs/DUMMY_DATA.md` — the instructor, locations, departments, courses, sessions, students, bookings and tickets are **the same records**. Only the rows marked **scanner-only** are added here |

> Rule: never invent a student, a course or a session that contradicts the Website's seed. The three apps must show the same business in the same month, or a cross-app check becomes impossible.

---

## 1. Centre and instructor (from the shared seed)

| Field | Value |
|---|---|
| Brand | Eng. Karim Mostafa / م. كريم مصطفى |
| Instructor | Eng. Karim Mostafa Hassan / م. كريم مصطفى حسن |
| Centre phone (shown in Help) | `+20 100 000 0001` |
| Centre WhatsApp | `+20 100 000 0001` |
| Locations | **LOC-NC** — Engineering Hub, Nasr City, 14 Abbas El-Akkad St., 3rd floor · **LOC-DK** — Engineering Hub, Dokki, 22 Mossadak St., 2nd floor |

Rooms are **scanner-only** (the shared model has no room field; the app shows `location.name` plus this label when present): LOC-NC has `قاعة ٢` / "Room 2" and `قاعة ٣` / "Room 3"; LOC-DK has `قاعة ١` / "Room 1". Two rooms in Nasr City is what makes the two-doors-open case (SCN-HOME-07) realistic rather than contrived.

## 2. Assistants (scanner-only — Dashboard DR-21 + SDR-02)

| # | Full name (AR / EN) | Phone | Email | `appAccess` | `isActive` | Password / code | Purpose |
|---|---|---|---|---|---|---|---|
| A1 | سارة محمود عبد الرحمن / Sara Mahmoud | `01000000001` | sara.m@example.com | ACTIVE | true | password `scanner-demo` | The normal signed-in assistant. Avatar: initials |
| A2 | كريم فتحي سليم / Karim Fathy | `01000000002` | — | INVITED | true | activation code `K7P2QX9M` | Tests SAC-01 activation, including an assistant with no email |
| A3 | نورهان عادل / Nourhan Adel | `01000000003` | nourhan@example.com | ACTIVE | **false** | password `scanner-demo` | Tests `ASSISTANT_INACTIVE` and SAC-10 |
| A4 | محمد سيد / Mohamed Sayed | `01000000004` | — | NONE | true | — | Created in the Dashboard, never invited. Tests "no access yet" |

Mock-only, documented in the README, absent from release builds (SMK-05/06). A2's code expires at the end of 2026-10-31 (Cairo) and is single-use (moved from 10-11 so it is still valid at the demo moment — SD-039); a fifth wrong attempt locks the phone for an hour (SBR-13).

## 3. The sessions the app sees

From the shared seed (Website `DUMMY_DATA.md` §10). The app only ever loads a session that has a meeting in or near its window.

| Session | Course | Location | Meetings (Cairo) | Capacity | Paid | Role in testing |
|---|---|---|---|---|---|---|
| `ETB-2610-A` | C1 ETABS | LOC-NC | Sat 17 + 24 + 31 Oct, Sat 7 Nov · **10:00–14:00** | 25 | 13 | **The main session.** Meeting 2 (24 Oct) is the one every screenshot shows |
| `RCD-2610-A` | C3 RC Design (ECP 203) | LOC-DK | Tue 13 + 20 + 27 Oct, Tue 3 + 10 Nov · **18:00–21:00** | 30 | 27 | A near-full evening session; a partially attended ticket |
| `SHD-2609-A` | C6 Shop Drawings | LOC-NC | Sat 5 + 12 + 19 + 26 Sep · 10:00–14:00 | 25 | 25 | **Ended.** Tests the window-closed and `NO_MEETING_TODAY` paths |
| `STL-2611-A` | C5 Steel Workshop | LOC-NC | Sat 14 Nov · 10:00–16:00 | 35 | 9 | Single-meeting session — "Meeting 1 of 1" wording |
| `SAF-2610-X` **scanner-only** | C2 SAFE | LOC-NC, room 3 | Sat 24 Oct · **11:00–17:00** | 20 | 8 | **Exists only to overlap `ETB-2610-A` meeting 2**, so the two-door case (SCN-HOME-07, SAC-08) can be tested. Marked clearly in the seed as scanner-mock-only |

**Window arithmetic for meeting 2 of `ETB-2610-A`** (Sat 24 Oct, 10:00–14:00, with the defaults 60/30):

| Moment | State shown |
|---|---|
| ≤ 08:59 | `OPENS_IN` — "يفتح بعد …" |
| 09:00 | window opens, Scan tab enables |
| 09:00–14:30 | `OPEN` — "المسح مفتوح — يغلق بعد …" |
| 14:30 | window closes, Scan tab disables, toast |
| ≥ 14:31 | `CLOSED` — "أُغلق منذ …" |

`SAF-2610-X` opens at 10:00 and closes at 17:30, so between **10:00 and 14:30 two doors are open** — exactly the case the door picker exists for.

## 4. The roster for `ETB-2610-A` (13 paid students)

The shared seed fixes this session at **13 paid bookings** of 25 seats (Website `DUMMY_DATA.md` §10). That is the roster, so the app's tally is "of 13" — a seat nobody bought is not someone to wait for. The Website seed fills the count with `Test Student 001…` records; they are given real Arabic names here, because the roster is a reading surface and "Test Student 007" hides every layout bug worth finding.

Students S1–S6 are the shared seed's own records, with their references and phone numbers unchanged.

| # | Full name | Department | Reference | Phone | M1 (17 Oct) | M2 (24 Oct) | Purpose |
|---|---|---|---|---|---|---|---|
| S1 | عمر عادل فتحي / Omar Adel Fathy | CIVIL | `KM-2610-7QX4PD` | `01000000101` | ✓ 10:05 | — | **The happy path.** Scan this one in every demo — it must be *not yet* on meeting 2 or it turns amber |
| S2 | نور الدين سمير / Nour El-Din Samir | STRUCT | `KM-2610-3MZ8RA` | `01100000102` | — | ✓ 10:08 | Arrived at meeting 2 without meeting 1 — tests "2 of 4" wording from a gap |
| S3 | مريم هاني يوسف / Mariam Hany Youssef | ARCH | `KM-2610-2DH5NC` | `01200000103` | ✓ 10:02 | ✓ 10:01 by سارة | **Already checked in** — the amber verdict, with the first time and the actor |
| S4 | يوسف طارق إبراهيم / Youssef Tarek Ibrahim | CM | `KM-2610-8KX1VP` | `01500000104` | ✓ 09:58 | — | **Manual check-in demo** (SAC-06): the dead-battery student |
| S5 | سلمى أشرف محمود / Salma Ashraf Mahmoud | OTHER: Environmental Engineering | `KM-2610-6FR2QM` | `01000000105` | — | — | **Longest department name** — tests row truncation |
| S6 | أحمد رضا جلال | SURV | `KM-2610-4WK9NB` | `01100000106` | ✓ 10:11 | ✓ 10:14 | Arabic-only name |
| S7 | عبد الرحمن محمد عبد العظيم الشربيني | CIVIL | `KM-2610-5JQ7TB` | `01022200107` | — | — | **Longest name in the seed** — every layout must survive it |
| S8 | حبيبة عز الدين / Habiba Ezz El-Din | STRUCT | `KM-2610-9ZN4HM` | `01122200108` | ✓ 10:07 | ✓ 10:19 | — |
| S10 | رنا شريف / Rana Sherif | ARCH | `KM-2610-7TM3WD` | `01022200110` | ✓ 10:14 | ✓ 10:21 | — |
| S11 | خالد نبيل / Khaled Nabil | CM | `KM-2610-2PV9GX` | `01122200111` | — | — | **Undo demo** (SAC-07): check in, then undo within 5 minutes |
| S12 | آية جمال / Aya Gamal | SURV | `KM-2610-6HR1LQ` | `01222200112` | ✓ 10:03 | ✓ 10:06 | — |
| S13 | طارق صبحي / Tarek Sobhy | CIVIL | `KM-2610-3XK5NF` | `01022200113` | — | ✓ 10:25 | — |
| S14 | منة الله حسن / Mennatallah Hassan | STRUCT | `KM-2610-8BG4VT` | `01122200114` | ✓ 10:09 | ✓ 10:12 | — |

**Not on the roster** — S9 exists only as a verdict fixture:

| # | Full name | Reference | State | Purpose |
|---|---|---|---|---|
| S9 | مصطفى كمال / Mostafa Kamal | `KM-2610-1CB8RK` | Booking `CANCELLED`, ticket `CANCELLED` | The `CANCELLED` verdict. Must **not** appear in the roster (only `PAID` bookings do — SCN-STU-01) |

**The documented demo state** — meeting 2 of `ETB-2610-A`, Sat 24 Oct 2026 at 10:12 Cairo:

| | |
|---|---|
| Arrived (8) | S2, S3, S6, S8, S10, S12, S13, S14 |
| Not yet (5) | S1, S4, S5, S7, S11 |
| Tally | **٨ من ١٣ حضروا · ٥ لم يحضروا** |
| After scanning S1 live | **٩ من ١٣ حضروا · ٤ لم يحضروا** |

The mock reaches this state deterministically from the fixed RNG seed; it is the state every screenshot in `DESIGN_SYSTEM.md` §7 shows.

## 5. Verdict test fixtures

One ticket per row of the SRS §7.4 decision table, so every verdict can be produced on demand. In dev builds the clock panel also lists these as "scan this" buttons, because pointing a camera at twelve printed codes is slower than tapping.

| Verdict | Fixture |
|---|---|
| `VALID` → **مسموح** | S1's `KM-2610-7QX4PD` on meeting 2 |
| `ALREADY_CHECKED_IN` → **تم مسبقًا** | S3's `KM-2610-2DH5NC` on meeting 2 (first check-in 10:01 by سارة محمود) |
| `MALFORMED` | Any non-ticket QR — e.g. `https://example.com`. Rejected on-device, no request |
| `INVALID_SIGNATURE` | S1's payload with the last signature character changed |
| `NOT_FOUND` | `TKT1.00000000-0000-4000-8000-000000000000.<valid-shape-sig>` |
| `NOT_PAID` | A ticket minted for a `PENDING_PAYMENT` booking (mock-only; the real system issues none) |
| `CANCELLED` | S9's `KM-2610-1CB8RK` |
| `EXPIRED` | S4's `KM-2609-8PJ7DX` from the ended `SHD-2609-A` |
| `WRONG_SESSION` | A paid `RCD-2610-A` ticket scanned at the `ETB-2610-A` door. Must name "التصميم الخرساني — ECP 203، الثلاثاء ٢٧ أكتوبر ٦:٠٠ م" |
| `NO_MEETING_TODAY` | A paid `STL-2611-A` ticket (14 Nov) scanned on 24 Oct |
| `WINDOW_CLOSED` | Any valid ticket with the clock panel set past 14:30 |
| `ASSISTANT_INACTIVE` | Sign in as A3 |
| `DEVICE_REVOKED` | The clock panel's "revoke this device" switch |
| Server unreachable | The clock panel's "force offline" / "force 500" switches |

## 6. Copy — Arabic first, English beside it

Only the strings whose exact wording matters are fixed here; the rest live in `src/i18n/messages/{ar,en}.ts`. Voice rules: `DESIGN_SYSTEM.md` §9.

### 6.1 The verdict words (fixed, never varied)

| Verdict | AR | EN |
|---|---|---|
| Admitted | **مسموح** | **Admitted** |
| Already checked in | **تم مسبقًا** | **Already checked in** |
| Refused | **مرفوض** | **Refused** |
| Queued (S9) | **في الانتظار** | **Queued** |

### 6.2 Reason sentences (SCN-SCAN-08)

| Code | AR | EN |
|---|---|---|
| `MALFORMED` | هذا ليس رمز تذكرة | This isn't a ticket code |
| `INVALID_SIGNATURE` | هذا الرمز غير صحيح — لم يصدر منّا | This code isn't valid — it wasn't issued by us |
| `NOT_FOUND` | لا توجد تذكرة بهذا الرمز | No ticket for this code |
| `NOT_PAID` | هذا الحجز غير مدفوع | This booking isn't paid |
| `CANCELLED` | هذه التذكرة ملغاة | This ticket was cancelled |
| `EXPIRED` | انتهت صلاحية هذه التذكرة | This ticket has expired |
| `WRONG_SESSION` | باب خطأ — هذه التذكرة لـ{course}، {day} {time} | Wrong door — this ticket is for {course}, {day} at {time} |
| `NO_MEETING_TODAY` | لا يوجد لقاء اليوم لهذه التذكرة | No meeting today for this ticket |
| `ALREADY_CHECKED_IN` | سُجِّل الحضور {time} بواسطة {assistant} | Checked in at {time} by {assistant} |
| `WINDOW_CLOSED` | المسح غير مفتوح لهذا اللقاء | Scanning isn't open for this meeting |
| `ASSISTANT_INACTIVE` | تم إلغاء صلاحيتك — تواصل مع المركز | Your access was removed — call the centre |
| `DEVICE_REVOKED` | تم تسجيل خروج هذا الجهاز | This device was signed out |
| unreachable | لم نتمكن من الوصول للسيرفر — لم يُسجَّل حضور الطالب بعد | Couldn't reach the server — the student is not checked in yet |

### 6.3 Window states (SCN-HOME-02)

| State | AR | EN |
|---|---|---|
| Opens in | يفتح المسح بعد {duration} | Scanning opens in {duration} |
| Opens at a date | يفتح {weekday} {date} {time} | Opens {weekday} {date} at {time} |
| Open | المسح مفتوح — يغلق بعد {duration} | Scanning open — closes in {duration} |
| Closing soon (< 15 min) | المسح يغلق بعد {duration} | Scanning closes in {duration} |
| Closed | أُغلق المسح منذ {duration} | Scanning closed {duration} ago |
| The rule, explained | المسح يعمل من ساعة قبل بداية اللقاء وحتى نصف ساعة بعد نهايته | Scanning works from one hour before the meeting starts until half an hour after it ends |

### 6.4 The tally and the door (SCN-HOME-03/07)

| Item | AR | EN |
|---|---|---|
| Tally | {n} من {total} حضروا · {remaining} لم يحضروا | {n} of {total} arrived · {remaining} not yet |
| All arrived | الجميع حضر — {total} من {total} | Everyone's here — {total} of {total} |
| Chosen door | أنت على: {course} · {room} | You're on: {course} · {room} |
| Change door | تغيير | Change |
| Door picker title | أي باب؟ | Which door? |
| Meeting label | اللقاء {n} من {m} | Meeting {n} of {m} |

### 6.5 Primary actions

| Action | AR | EN |
|---|---|---|
| Start scanning | ابدأ المسح | Start scanning |
| Open the students list | قائمة الطلاب | Open the students list |
| Check in manually | تسجيل الحضور يدويًا | Check in manually |
| Undo check-in | إلغاء تسجيل الحضور | Undo check-in |
| Sign in | تسجيل الدخول | Sign in |
| Activate my account | تنشيط الحساب | Activate my account |
| Call the centre | اتصال بالمركز | Call the centre |
| Send now (queue) | إرسال الآن | Send now |

Confirmations repeat the verb: تسجيل الحضور → **تم تسجيل الحضور** · إلغاء تسجيل الحضور → **تم إلغاء التسجيل** · حفظ التغييرات → **تم حفظ التغييرات**.

### 6.6 The designed states (DESIGN_SYSTEM §8)

| State | AR heading | AR body | Action |
|---|---|---|---|
| No active meeting | لا يوجد لقاء الآن | يفتح الباب القادم {weekday} {date} {time} | تحديث |
| Nothing scheduled | لا توجد لقاءات مجدولة | سيظهر اللقاء هنا بمجرد جدولته من المركز | تحديث |
| Offline (banner) | لا يوجد اتصال | لا يمكن تسجيل الحضور الآن | — |
| Offline (scan screen) | لا يوجد اتصال بالإنترنت | المسح يحتاج اتصالًا للتحقق من التذكرة. استخدم قائمة الطلاب أو كشف الحضور المطبوع | إعادة المحاولة · قائمة الطلاب |
| Camera permission, first ask | التطبيق يحتاج الكاميرا | تُستخدم الكاميرا لقراءة رمز التذكرة فقط | السماح |
| Camera permission, blocked | الكاميرا غير مسموح بها | افتح إعدادات الهاتف واسمح بالكاميرا لهذا التطبيق | فتح الإعدادات · قائمة الطلاب |
| Roster empty | لا أحد حجز هذا اللقاء بعد | ستظهر أسماء الطلاب هنا بمجرد اكتمال الحجز | تحديث |
| Roster no results | لا نتائج لـ"{term}" | جرّب الاسم الأول فقط أو آخر أربعة أحرف من رقم الحجز | مسح البحث |
| Error | تعذّر تحميل البيانات | تحقق من الاتصال وحاول مرة أخرى | إعادة المحاولة |

### 6.7 Auth copy

| Item | AR |
|---|---|
| App name | بوابة الحضور |
| Sign-in subtitle | مركز م. كريم مصطفى |
| Accounts notice | الحسابات يصدرها المركز — لا يوجد تسجيل جديد من التطبيق |
| Wrong credentials | رقم الهاتف أو كلمة المرور غير صحيحة |
| Rate limited | محاولات كثيرة — حاول بعد {duration} |
| Session expired | انتهت الجلسة — سجّل الدخول مرة أخرى |
| Forgot password | المركز يصدر لك رمز تنشيط جديد. تواصل معهم. |
| Password rules | من ٨ إلى ٦٤ حرفًا، وتحتوي على حرف ورقم على الأقل |
| Activation attempts | {n} محاولات متبقية |
| Activation locked | تم إيقاف التنشيط لمدة ساعة بعد ٥ محاولات خاطئة |
| Name is locked | اسمك يحدده المركز |
| Phone change needs password | رقم الهاتف هو اسم الدخول — أدخل كلمة المرور لتأكيد التغيير |
| Phone taken | رقم الهاتف مستخدم بالفعل لمساعد آخر |

## 7. Seeding rules for the mock

1. **One deterministic RNG** seeded with the constant `scanner-v1` — no `Math.random()` anywhere in the seed, so every screenshot and test is reproducible.
2. **The clock** is real by default. The dev panel sets an offset; the documented demo state is **Sat 24 Oct 2026, 10:12 Cairo** — meeting 2 of `ETB-2610-A` open, 8 of 13 arrived, `SAF-2610-X` also open.
3. **Signatures** are generated at seed time with a development-only secret that lives in the mock module and never leaves it. Never hard-code a signature string; never put a real secret in the repo (SNFR-SEC-04).
4. **Business rules** come from `src/domain/` — the mock calls the same pure functions the app does, so the mock and the app can never disagree about the window or the verdict order.
5. **Latency** 150–400 ms; a 4 s "slow network" switch for testing the check-in timeout.
6. The whole seed, the fixtures and the dev panel live under `src/services/mock/` and are dynamically imported, so a release build contains none of it (SMK-06).
