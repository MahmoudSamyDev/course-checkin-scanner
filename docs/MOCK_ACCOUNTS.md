# Mock login credentials (development only)

These accounts exist **only inside the mock server** (`EXPO_PUBLIC_API_MOCKING=true`, dev builds / Expo Go). They are fake, are not in any release build, and do nothing against a real backend. Source: `src/services/mock/seed/assistants.ts`.

| # | Name | Phone (type either form) | Password / code | What it is for |
|---|---|---|---|---|
| A1 | Sara Mahmoud / سارة محمود عبد الرحمن | `01000000001` | password **`scanner-demo`** | The normal signed-in assistant. Use this one |
| A2 | Karim Fathy / كريم فتحي سليم | `01000000002` | activation code **`K7P2QX9M`** | First-time activation: sign-in screen → "First time? Activate", then choose a password (8–64 chars, a letter and a digit) |
| A3 | Nourhan Adel / نورهان عادل | `01000000003` | password `scanner-demo` | **Deactivated**: signing in shows "your access was removed" |
| A4 | Mohamed Sayed / محمد سيد | `01000000004` | none | Never invited: cannot sign in (generic "wrong phone or password") |

## Notes

- The phone can be typed as `01000000001`, `+201000000001`, or with spaces / Arabic digits.
- **The mock starts at the demo moment** (Sat 24 Oct 2026, 10:12 Cairo — two doors open), not at today's date: the seed is a fixed October 2026 world.
- **A2's code expires at the end of 31 Oct 2026** (mock time) and is single-use. If the mock clock was moved past that date (dev panel), or after activating once, use **Dev panel → Reset the mock**.
- Rate limits are simulated: 10 wrong sign-ins per phone per hour, and 5 wrong activation codes lock activation for an hour. Dev panel → Reset clears them.
- A new password set during activation lasts only until the app is restarted (the mock resets its data).

## Useful in the dev panel (long-press the Home title, or Profile → Dev panel)

- Clock presets (08:35 / 10:12 / 14:20 / 15:30 / 18:00), second door on/off, force offline, force 500.
- **Accept ANY QR code** is on by default: any QR you scan becomes a seeded student (see SD-037).
- Buttons to deactivate the signed-in assistant, revoke this device, or expire the token.

The mock's own ticket-signing secret and test data are not real; nothing here is a real credential.
