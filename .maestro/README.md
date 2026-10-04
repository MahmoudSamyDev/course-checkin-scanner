# Maestro flows

Device end-to-end tests for the acceptance criteria SAC-01…14 (`docs/SRS.md` §9).

- `smoke.yaml` — launches the app signed out and checks the shell. A placeholder until S10.
- Install the CLI: https://docs.maestro.dev/getting-started/installing-maestro (not an npm package).
- Flows run against a **development build** on a physical Android phone (the mock is only present
  in dev builds — `EXPO_PUBLIC_API_MOCKING=true`). Never against a release build.
