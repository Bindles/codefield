# Reproducible QA profiles (QA01)

Card: **QA01 — Freeze reproducible fixtures**. Seed clean, returning and
quota-bound profiles, then run each twice with identical outcomes.

The fixtures live in [`tools/qa-profiles.mjs`](../tools/qa-profiles.mjs). The
entry point is [`tools/seed-profiles.mjs`](../tools/seed-profiles.mjs).
Evidence is written to `.cache/qa/profiles.json`.

## Run it

Start the app first (`npm start`), then:

```
node tools/seed-profiles.mjs
```

The command exits 0 only when all three profiles produce the same outcome in
two separate browser profiles and each fixture is valid. Set `CODEFIELD_URL`
when the app is not on `http://127.0.0.1:8765`. The tool uses the system Edge or
Chrome in headless mode and deletes each temporary profile.

## Fixtures

| Profile | Stored work | Expected boot |
| --- | --- | --- |
| `clean` | None. Origin storage is cleared before boot. | Ruby starter, status `Starter`, no stored draft |
| `returning` | Playground draft (Python two-sum loop), one saved version (`Baseline`), one practice attempt for `two-sum`, one practice draft, one library file (`solve.py`) | Python draft restored, status `Draft restored` |
| `quota-bound` | The returning data, then origin storage filled to the browser limit | Python draft restored, the next write throws `QuotaExceededError` |

Seeding happens on a same-origin page without the app (`/healthz`). The app is
never running while the storage is replaced, so its `pagehide` save cannot
overwrite the fixture. The library file is written through the real
`workspace-library.js` module, not with a hand-built shape.

## Measured evidence

Run on 2026-12-14, Node v26.13.0, headless Microsoft Edge, 1280×900,
`http://127.0.0.1:8765/app/`. Two runs per profile; 17.8 s in total.

| Profile | Runs | Identical | Fixture valid | Language | File | Save status | Editor chars | Keys | Console errors | Failed requests |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `clean` | 2 | yes | yes | ruby | playground.rb | Starter | 94 | 3 | 0 | 0 |
| `returning` | 2 | yes | yes | python | playground.py | Draft restored | 214 | 4 | 0 | 0 |
| `quota-bound` | 2 | yes | yes | python | playground.py | Draft restored | 214 | 5 | 0 | 0 |

Quota fill: **5,239,212 characters**, then a probe write failed with
`QuotaExceededError`. Body hashes were equal for the `returning` and
`quota-bound` runs (`075309dcfc6dafaf`), which is expected: full storage
changes the save path, not the restored draft.

The compared signature contains: title, heading, language, file name, save
status, version option labels, visible body text (length and hash), editor text
(length and hash), sorted storage keys, stored values (hash), console errors
and failed requests.

## Volatile values

Two runs cannot have byte-identical storage, because the workspace library
mints random UUIDs and ISO timestamps. The signature replaces them before the
comparison:

- ISO timestamps become `<iso>`.
- Locale date and time strings (version labels) become `<time>`.
- UUIDs become `<id>`.

No other field is masked. A change in source, language, status, key set or
error list changes the signature and fails the run.

## What the first run found

The first version of the `returning` fixture stored a history entry without a
`result`. The Playground read `result.value` while it restored the last run and
threw `TypeError: Cannot read properties of undefined (reading 'value')`. The
fixture now stores the result with the entry. Real saved history always has
one, so a fixture without it does not represent a returning learner.

## Limits

- The quota size belongs to the browser build and profile. The tool reports the
  measured size and fails when the probe write does not throw; it does not
  assume a fixed byte limit.
- The check uses one desktop viewport (1280×900). Phone widths and long
  sessions are outside this card.
- The profiles are storage fixtures, not a full browser matrix. They do not
  cover Chrome, Firefox, Safari or a physical device.
- The run proves equal boot outcomes twice on this machine. It is not a test of
  concurrent writes; FS06 owns that.
- The app must be running. A missing server or browser exits non-zero with a
  message.
