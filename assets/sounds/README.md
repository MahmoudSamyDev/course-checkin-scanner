# Scan sounds

Generated for this app (pure sine tones with an 8 ms fade in/out, 22 050 Hz, 16-bit mono WAV) — no third-party audio, no licence to track. Played by `src/features/scan/sound.ts` when **Settings → Scan sound** is on (SCN-SCAN-09).

| File | Outcome | Shape |
|---|---|---|
| `admitted.wav` | مسموح | two rising notes, B5 → E6, 180 ms |
| `already.wav` | تم مسبقًا | two equal A5 beeps (matches the double haptic), 230 ms |
| `refused.wav` | مرفوض | two low notes, A3 → G3, 350 ms |
| `neutral.wav` | queued / not recorded | one soft E5 note, 120 ms |

To regenerate or change one, keep each under ~400 ms: a sound longer than the gap between two students slows the door.
