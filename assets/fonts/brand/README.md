# Brand fonts — Alexandria + IBM Plex Sans Arabic

The platform type pair (`docs/DESIGN_SYSTEM.md` §4), as TTF. React Native cannot load the
`woff2` files the Website and Dashboard use, and their woff2 files are additionally **subset
by script** (`alexandria-arabic` / `alexandria-latin`), which React Native cannot combine into
one family. These are full files covering Arabic and Latin in a single face.

| File | Weight | Role |
|---|---|---|
| `Alexandria-SemiBold.ttf` | 600 | Screen titles, the verdict word, the tally |
| `Alexandria-Bold.ttf` | 700 | The verdict word at its largest |
| `IBMPlexSansArabic-Regular.ttf` | 400 | Body, inputs, captions |
| `IBMPlexSansArabic-Medium.ttf` | 500 | Labels, tab labels |
| `IBMPlexSansArabic-SemiBold.ttf` | 600 | Student names, card titles, headings |
| `IBMPlexSansArabic-Bold.ttf` | 700 | Emphasis |

## Provenance

Fetched from the upstream `google/fonts` repository (`ofl/alexandria`, `ofl/ibmplexsansarabic`),
both OFL-1.1 — licences beside this file. Alexandria ships upstream only as a **variable** font
(`Alexandria[wght].ttf`); variable fonts are unreliable with React Native on Android, so the two
weights here were instanced to static faces with `fonttools`' `instantiateVariableFont`.

## Why the internal names were rewritten

With the `expo-font` config plugin, **Android resolves a font by its asset filename while iOS
resolves it by the font's PostScript name**. Upstream these disagree (`Alexandria SemiBold` vs
`Alexandria-SemiBold`), which produces the classic bug where type is correct on Android and falls
back to the system font on iOS. Every internal name in these files — family (1), full name (4),
PostScript name (6) and typographic family (16) — was set equal to the filename stem, so one file
is one `fontFamily` on both platforms. That is the same pattern the original boilerplate used for
`Rubik-Bold` / `Tajawal-Medium`, so `tailwind.config.js` maps straight onto these names:

```js
fontFamily: {
  title: ["Alexandria-SemiBold"],
  "title-bold": ["Alexandria-Bold"],
  sans: ["IBMPlexSansArabic-Regular"],
  "sans-medium": ["IBMPlexSansArabic-Medium"],
  "sans-semibold": ["IBMPlexSansArabic-SemiBold"],
  "sans-bold": ["IBMPlexSansArabic-Bold"],
}
```

Declare all six in the `expo-font` plugin in `app.json` and **do not** also load them with
`useFonts` (`BOILERPLATE_AUDIT.md` B-09). If a weight is ever regenerated, rewrite the names the
same way or iOS will silently fall back.
