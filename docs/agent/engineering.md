# Engineering Standards — Scanner app

> Read on demand (`AGENTS.md` §5.1). Expo/React Native, expo-router, RTK Query, state, architecture, camera, security, performance.

## 1. Expo & React Native

- **Expo SDK 54, managed workflow.** Never eject, never add a native module that needs a config plugin you haven't justified in `DECISIONS.md`. Add packages with `npx expo install` so the SDK-compatible version is chosen; never `npm install expo-*`.
- The versions in `package.json` are pinned by the product owner. **Do not upgrade.** If a type error points at a version mismatch, fix the code, not the version.
- `expo-camera` **is included in Expo Go**, barcode scanning included — develop the scan flow there. What Expo Go cannot give you: the Arabic camera-permission string from the config plugin (iOS shows Expo's own generic prompt), the branded icon and splash, the custom scheme, and representative release performance. So the permission copy, the thermal/battery run and the latency numbers are verified on a build, not in Expo Go.
- Every module must be safe to import at startup: no top-level `await`, no `SecureStore` read at module scope, no `Dimensions`-derived constant that breaks on rotation. `src/config/env.ts` throws on a missing variable — keep that throw behind a readable startup screen (B-11).
- Use the right primitives: `Pressable` (never `TouchableOpacity` for new code), `FlatList`/`SectionList` for any list that can grow (never `ScrollView` + `map`), `KeyboardAvoidingView` on every form, `useSafeAreaInsets` on every screen.
- No nested vertical scrolling. A screen scrolls, or a list inside it scrolls — never both.

## 2. Routing (expo-router 6)

- Route files are **thin**: a screen component composed from `src/features/*`, nothing else. No data logic, no business rules.
- The auth gate lives in `app/(root)/_layout.tsx` only. Child routes never re-check auth; they read the assistant with `useMeQuery()`.
- `typedRoutes` is on — use the generated `Href` types; don't build route strings by hand.
- Groups: `(auth)` is a stack, `(root)/(tabs)` is the tab navigator, `(modals)` are presented modally (`presentation: "modal"` on iOS, a sheet on Android). Never a tab inside a tab, never a stack deeper than two levels.
- `useFocusEffect` drives camera acquisition and release, roster refresh on focus, and the per-screen `StatusBar` style.
- Hardware back: default behaviour everywhere except a dirty form, where `usePreventRemove` (or a `beforeRemove` listener) asks to discard.

## 3. Data: RTK Query over the existing axios client

- **One API slice** (`src/store/api.ts`) built on the boilerplate's `baseQueryWithAxios`, with `X-Client: scanner`, `X-Client-Version`, the bearer token from `tokenStore`, and a 4 s timeout override on the check-in path.
- Each feature injects its endpoints in `src/features/<feature>/api.ts` and exports the hooks. Endpoint names match SRS §7.3 (`getActiveMeetings`, `getRoster`, `confirmCheckIn`, `manualCheckIn`, `undoCheckIn`).
- `transformResponse` unwraps `{ data }` **and** feeds `serverTime` into `serverClock` on every response — that is how SCN-GEN-08 is satisfied without a dedicated call.
- **Tags:** `ActiveMeetings`, `Roster`, `Me`. A confirm/manual/undo invalidates `Roster` and `ActiveMeetings` (the count) and nothing else. No manual refetch calls.
- **Polling** exactly where the SRS says: active meetings 30 s while a window is open, roster 60 s while a window is open. Polling stops when the screen is unfocused or the app is backgrounded.
- **Idempotency:** every check-in-creating mutation sends `Idempotency-Key: <clientScanId>` where `clientScanId = crypto.randomUUID()` generated **once per user action** and reused on every retry. A retry must never create a second record (SBR-07).
- **Optimistic updates:** only for the roster row after a confirmed success — never before the server answers. The door cannot show a green verdict on optimism.
- **Errors:** `getApiError(error)` maps `{ code, message, fields }` to a field error (`setError`) or a verdict/state. Never surface a raw code to the assistant; map it through the §7.4 copy table.

## 4. State

| Kind | Home |
|---|---|
| Server data | RTK Query — the only cache |
| The chosen door (`meetingId`) | `session` slice (client-only, cleared when the window closes or on sign-out) |
| Offline queue | `queue` slice + `AsyncStorage` (S9) |
| Auth tokens | `expo-secure-store` via `tokenStore`; the slice holds only `isAuthenticated` and the profile reference |
| Form state | React Hook Form |
| Ephemeral UI (sheet open, torch on) | `useState` |
| Device preferences (sound, haptics, language) | `AsyncStorage` via a small typed `settings` store |

Add a slice only with a written reason in `DECISIONS.md`. Never duplicate server state into Redux.

## 5. Architecture

```
app/                      routes only, thin
src/features/<name>/      api.ts · components/ · schema.ts · hooks/ (+ tests beside them)
src/components/ui/        generic primitives — no business words in their names
src/components/scan/      Viewfinder · VerdictCard · ScanControls
src/domain/               platform types (DR-*), reason codes, pure rules + tests, constants
src/services/             apiClient · tokenStore · queueStore · serverClock · settings · mock/
src/i18n/                 provider · messages/{ar,en}.ts
src/store/                store · api · slices
src/theme/                tokens.ts (mirrors tailwind.config.js)
src/config/               env.ts
```

`components/ui` never imports from `features/`. A feature never imports another feature's internals — share through `domain/` or a small public `index.ts`. A business rule never lives in a component.

## 6. The camera (the part that is easy to get wrong)

- Mount `CameraView` only when: the screen is focused **and** the window is open **and** permission is granted **and** the app is foregrounded. Four conditions, one derived boolean.
- `barcodeScannerSettings={{ barcodeTypes: ["qr"] }}` — nothing else. More types means slower decoding for no product value, and iOS supports QR only.
- `onBarcodeScanned` fires repeatedly for the same code. Guard it: a `useRef` holding `{ lastPayload, lastAt }`, ignore the same payload within 3 s, and ignore everything while a verdict sheet for a different payload is open (SCN-SCAN-04). Do this in a ref, not in state — a `setState` per frame will drop frames.
- **Shape-check before the network** (SCN-SCAN-05): `/^TKT1\.[0-9a-f-]{36}\.[A-Za-z0-9_-]{20,}$/`. A payload that fails never leaves the device.
- Release on blur: the cleanup in `useFocusEffect` must set the mount flag false. A camera left mounted in the background is the battery and heat bug.
- Torch is `enableTorch` on `CameraView`; hide the control when the device reports no torch rather than failing.
- Expect `onBarcodeScanned` to fire during the verdict animation — the guard above is what prevents a double submit, not the sheet's visibility.

## 7. Time

- `serverClock` holds `offsetMs = serverTime − deviceTime`, updated on every response. `now()` returns `Date.now() + offsetMs`.
- Every countdown, every "arrived at", and every window display uses `serverClock.now()`. **`Date.now()` appears nowhere outside `serverClock`** — ESLint flags it.
- Countdowns tick with a single 1 s interval owned by `WindowGauge`, not with a re-render of the screen.
- Formatting in `Africa/Cairo` with Latin digits, through `src/domain/format.ts`. Never `toLocaleString` without an explicit timezone and locale.

## 8. Forms

React Hook Form + `zodResolver`. Validate on blur, then on change. Labels always visible. The right `keyboardType` (`phone-pad`, `email-address`, `default`), `textContentType`/`autoComplete` for the password manager, `returnKeyType` chaining fields, `secureTextEntry` with a show/hide toggle. Server field errors mapped back onto fields by the `fields` key. A failed submit never loses what the user typed. A dirty form guards navigation.

## 9. Performance

- Measure before optimising. `memo`/`useMemo`/`useCallback` only where a re-render problem was observed (SNFR-PERF-06).
- `FlatList`: stable `keyExtractor`, a memoised row component, `getItemLayout` for the fixed 72 px roster row, sensible `initialNumToRender`. The search input must not re-render the whole list on each keystroke — debounce 300 ms and keep the term in a ref-backed state local to the header.
- Keep heavy work off the JS thread during scanning: no JSON parsing of large payloads, no image processing, no animation driven from JS (`react-native-reanimated` runs on the UI thread — use it).
- Images: `expo-image` with explicit dimensions, a placeholder and a failure state. Avatars are small and cached. Never a full-size photo in a list.
- Release build only: minified, `console.*` stripped, no mock module, no unused font weight.

## 10. Security & privacy (the hard rules)

- Tokens in `expo-secure-store`, **two keys**, `WHEN_UNLOCKED_THIS_DEVICE_ONLY`, never in `AsyncStorage`, Redux, a log or a crash report.
- No secret in the repository or in an `EXPO_PUBLIC_*` variable — those are inside the APK.
- Never log a QR payload, a phone number, a name or a booking reference. `__DEV__`-only logging, method and path at most.
- No student data written to device storage, ever (SNFR-PRIV-03). The roster lives in the RTK Query cache and dies with the process.
- Permissions: camera and photo library only, requested in context. No permission in the manifest the product does not use.
- Parse every response defensively: a missing field must not crash the door.

## 11. i18n

All copy in `src/i18n/messages/{ar,en}.ts` with typed keys. ICU plurals for every count (Arabic has six forms). Logical direction only — `ms-*`/`me-*`/`ps-*`/`pe-*`/`start-*`/`end-*`, `textAlign: "start"`; a literal `left`/`right`/`ml-*`/`mr-*` in a layout is a bug. Mirror directional icons. Isolate references, phone numbers and course codes with `dir="ltr"` / `<Text>` wrapping that forces LTR. Changing the language calls `Updates.reloadAsync()` after a confirmation (SCN-GEN-03).

## 12. The mock transport

- An axios adapter in `src/services/mock/`, installed only when `EXPO_PUBLIC_API_MOCKING === "true"`, behind a dynamic import so the module is tree-shaken out of release builds.
- Handlers mirror SRS §7.3 exactly — same paths, payloads, status codes, error codes. They call the **same pure functions** from `src/domain/` that the app uses, so the mock and the app can never disagree about a rule.
- The seeded dataset comes from `docs/DUMMY_DATA.md` with a deterministic RNG.
- The dev clock panel (SMK-03) sets a mock offset; it is the only way to test the window rule quickly.
- Never import `src/services/mock` from app code outside the adapter installation point and tests.
