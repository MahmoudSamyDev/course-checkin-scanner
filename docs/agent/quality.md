# Quality Standards — Scanner app

> Read at the end of every phase (VERIFY → REPORT).

## 1. Verification checklist (every phase)

> **Build-ahead mode** (`AGENTS.md` §5.3): run the **Automated** block only. Everything under *On a real device* and *Scan phases additionally* is deferred — append it to `docs/DEVICE_VERIFICATION.md` and mark the phase **🧪**, never ✅.

**Automated — always, in both passes**
- [ ] `npm run typecheck` and `npm run lint` pass (lint includes: no raw hex, no `left`/`right` in layout, no `Date.now()` outside `serverClock`, a11y rules)
- [ ] `npm run check:release` passes when mock/dev/`__DEV__` code changed (no unit tests — SD-040)
- [ ] The relevant Maestro flows pass on a physical Android device
- [ ] A release build succeeds and contains no mock code: `grep -r "scanner-demo\|services/mock" <bundle>` finds nothing

**On a real device** — *deferred in build-ahead mode* (Expo Go on a physical phone; Arabic and English; 360 / 390 / 412 px; 130 % font scale — **look at the screenshots**)
- [ ] Layout correct at every size; no clipped, overlapping or truncated text; no horizontal scroll
- [ ] Long Arabic names, long course titles and 8-character references all fit
- [ ] Safe areas correct with and without a notch / gesture bar
- [ ] Keyboard: no covered input, focus chaining works, dismiss works, dirty-form guard fires
- [ ] Every state: loading skeleton, empty, no results, error, permission denied, offline, window closed
- [ ] RTL: mirrored layout, mirrored chevrons, Latin fragments isolated
- [ ] Back gesture / hardware back behaves natively everywhere
- [ ] TalkBack: every control labelled, every verdict announced, the flow completable without the camera
- [ ] No console errors or warnings
- [ ] Nothing in the UI shows a student's email or any amount

**Scan phases additionally** — *deferred in build-ahead mode*
- [ ] Real QR codes read: on a bright screen, a dim screen, a cracked screen, and printed on paper
- [ ] Scan-to-verdict measured (p95 ≤ 1 s against the mock's latency)
- [ ] 30 minutes continuous scanning: no crash, no thermal throttling, battery drain reasonable
- [ ] Camera released on blur, on background, and when the window closes — verified, not assumed
- [ ] Repeat scans of the same code create exactly one record
- [ ] Airplane mode mid-scan behaves per SCN-SCAN-14

## 2. Self code review

- Is it simpler than it could be? Is any component doing two jobs? Any duplication?
- Is all server data in RTK Query, with tags that refresh exactly what changed?
- Do the mock handlers match SRS §7.3 exactly (paths, payloads, status codes, error codes)?
- Are the business rules in `src/domain/` as pure tested functions, not in components?
- Is every check-in-creating call idempotent with a `clientScanId` reused across retries?
- Could any rule be bypassed by changing the device clock, editing storage, or replaying a request?
- Is any student data in storage, a log, a URL or a diagnostic?
- Is the camera mounted exactly when it should be?
- Accessible, performant on a cheap phone, correct in both languages? Does it match the SRS? Cite the IDs.

## 3. Traceability (`docs/PROGRESS.md`)

| Requirement (SCN/SUS/SAC) | Route | Component(s) | Endpoint(s) | States verified | Tests | Status |
|---|---|---|---|---|---|---|

Mark ✅ only after §1 passes **on a device**. In build-ahead mode the Automated block passing earns **🧪**, nothing more.

## 4. Phase report (append to `docs/PROGRESS.md`)

```
Phase Sx — <name>: 🧪 built, not device-verified / ✅ complete / ⚠️ complete with notes / ⛔ blocked
Delivered: <by requirement ID>
Verified headlessly: <typecheck / lint / tests — counts and result>
Deferred to device: <the D-ids appended to DEVICE_VERIFICATION.md>
Needs a human eye: <anything you implemented on a guess because you could not see it>
API contract: <endpoints added/changed — flag changes for the Website backend>
Decisions/assumptions: <SD-IDs>
Known issues / deferred: <items + reason>
Next: <next phase and first task>
🎓 Claude ecosystem lesson: <block per CLAUDE.md>
```

## 5. Definition of Done (Scanner V1)

- [ ] Every route in SRS §3.2 works, with the auth gate
- [ ] SAC-01…SAC-14 pass against the mock (S10), then against the real API (S11)
- [ ] Every data view has loading, empty, no-results, error, permission and offline states
- [ ] Verified on **two physical devices**, one low-end, in Arabic and English, at 130 % font scale
- [ ] The verdict card signed off outdoors in daylight
- [ ] WCAG-equivalent basics: labels, roles, announcements, 48 px targets, contrast, no colour-only meaning
- [ ] No student data in storage, logs or diagnostics; no secret in the bundle; tokens in SecureStore only
- [ ] No mock code or mock credentials in the release build
- [ ] One real meeting admitted end to end, with check-ins visible in the Dashboard
- [ ] Traceability complete; independent review done (S7 and S12) and the issues fixed
