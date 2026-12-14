# Startup and interaction baseline (PF01)

Card: **PF01 · Measure startup and interaction.** Record 20 cold and 20 warm
samples, p50 and p95, transfer bytes and long tasks on named hardware.

Status: measured on 14 December 2026. 20 cold and 20 warm samples completed,
plus 10 picker interactions. No sample failed and no sample had a console error
or a failed request. Latest quiet run: 21:49 UTC.

## Environment

| Item | Value |
| --- | --- |
| Machine | ASUS-TUF-Z790 |
| CPU | 12th Gen Intel Core i7-12700KF, 20 logical cores |
| Memory | 31.8 GiB |
| System | Windows 11 Home, build 26300 |
| Browser | Microsoft Edge 159.0.4402.55, headless new mode |
| Node | v26.13.0 |
| App | `http://127.0.0.1:8765/app/` on the same machine |
| Viewport | 1440 × 900, device scale 1 |
| Throttling | None. No CPU or network limit. |
| Run | 40 s for all 50 samples |

## What each number means

- **Usable editor**: the first frame where the editor holds text, the Run button
  is enabled and the language picker has a value. A page script checks every
  16 ms from document start. The number is `performance.now()` at that frame,
  which starts at navigation.
- **Cold**: a new browser process and a new profile for each sample. Cache,
  storage and service worker are empty.
- **Warm**: one profile, one discarded first load, then 20 reloads. The service
  worker and the HTTP cache are warm.
- **Transfer bytes**: the sum of `transferSize` for the navigation and every
  resource entry. A cached response reports 0.
- **Long tasks**: every `longtask` entry from `PerformanceObserver`, observed
  with `buffered: true` before the app scripts run.
- **Picker interaction**: a real click on **Find a problem**, timed to the frame
  where the dialog is open.

## Command

```bash
node tools/startup-benchmark.mjs
node --test tests/startup-benchmark.test.js
```

Options: `--cold 20 --warm 20 --interaction 10 --width 1440 --height 900`.
Every raw sample is written to `.cache/perf/startup.json`.

## Cold results (n = 20)

| Measure | p50 | p95 | min | max |
| --- | ---: | ---: | ---: | ---: |
| Usable editor | 192 ms | 209 ms | 181 ms | 256 ms |
| Load event | 193 ms | 210 ms | 181 ms | 256 ms |
| DOMContentLoaded | 171 ms | 188 ms | 159 ms | 235 ms |
| Time to first byte | 3 ms | 3 ms | 2 ms | 4 ms |
| Transfer | 428,432 B | 428,432 B | 428,432 B | 428,432 B |
| Long tasks | 1 | 1 | 1 | 1 |
| Long-task total | 67 ms | 132 ms | 64 ms | 133 ms |

## Warm results (n = 20)

| Measure | p50 | p95 | min | max |
| --- | ---: | ---: | ---: | ---: |
| Usable editor | 94 ms | 148 ms | 64 ms | 153 ms |
| Load event | 83 ms | 139 ms | 60 ms | 150 ms |
| DOMContentLoaded | 64 ms | 115 ms | 46 ms | 120 ms |
| Time to first byte | 7 ms | 34 ms | 5 ms | 36 ms |
| Transfer | 41,101 B | 41,101 B | 41,101 B | 41,101 B |
| Long tasks | 0 | 1 | 0 | 1 |
| Long-task total | 0 ms | 50 ms | 0 ms | 51 ms |

## Interaction (n = 10)

| Measure | p50 | p95 | min | max |
| --- | ---: | ---: | ---: | ---: |
| Click **Find a problem** to open dialog | 12 ms | 19 ms | 12 ms | 19 ms |

## What the numbers say

- A cold first visit transfers about 428 KB and becomes usable in about 192 ms
  on this machine. The load event adds almost nothing after that, because the
  editor is ready before the last resources settle.
- A warm reload transfers about 41.1 KB. Every script and style comes from the
  cache and reports 0 transfer bytes.
- The one cold long task is about 67 ms. It runs during boot and does not push
  the usable editor past 256 ms. A warm reload has one short long task or none
  (0–51 ms).
- The picker opens in about 12 ms. The handler does not wait for the catalog
  request before the dialog becomes visible.

## Spread between runs

Earlier runs on the same machine measured cold p50 204, 213, 223 and 245 ms,
and warm p50 140, 69, 87 and 155 ms. This run, made alone, measured cold p50
192 ms and warm p50 94 ms. The warm samples split into two groups: the fastest
reload was 64 ms and the slowest 153 ms, so the warm median can move between
runs. Treat both numbers as samples, not a budget; PF03 sets the budgets.

## Limits

- One browser (Edge), one machine, one viewport. Chrome, Firefox, Safari, a
  phone and a physical Android device are not covered.
- The server runs on the same machine as the browser. Network cost is a LAN or
  local loop, not a real connection.
- No CPU or network throttling. A midrange laptop and a 4G phone will be slower.
- Headless mode is not the same as a visible window with a compositor.
- The warm path uses the service worker. A user with a disabled service worker
  sits between the cold and warm numbers.
- Interaction covers one click. Typing latency, editor input and long sessions
  belong to PF04 and PF03.
- These numbers are a baseline, not a pass or fail. PF03 sets the budgets.

## Evidence

- Raw samples: `.cache/perf/startup.json` (git-ignored, regenerate with the
  command above).
- Console errors: 0 across all 20 cold samples. Failed requests: 0.
