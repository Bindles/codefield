# Startup and interaction baseline (PF01)

Card: **PF01 · Measure startup and interaction.** Record 20 cold and 20 warm
samples, p50 and p95, transfer bytes and long tasks on named hardware.

Status: measured on 14 December 2026. 20 cold and 20 warm samples completed,
plus 10 picker interactions. No sample failed and no sample had a console error
or a failed request.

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
| Usable editor | 223 ms | 227 ms | 211 ms | 235 ms |
| Load event | 224 ms | 227 ms | 212 ms | 236 ms |
| DOMContentLoaded | 197 ms | 202 ms | 186 ms | 210 ms |
| Time to first byte | 3 ms | 4 ms | 3 ms | 4 ms |
| Transfer | 425,400 B | 426,120 B | 425,400 B | 426,120 B |
| Long tasks | 1 | 1 | 1 | 1 |
| Long-task total | 74 ms | 75 ms | 72 ms | 77 ms |

## Warm results (n = 20)

| Measure | p50 | p95 | min | max |
| --- | ---: | ---: | ---: | ---: |
| Usable editor | 155 ms | 183 ms | 67 ms | 193 ms |
| Load event | 138 ms | 172 ms | 64 ms | 179 ms |
| DOMContentLoaded | 106 ms | 140 ms | 49 ms | 141 ms |
| Time to first byte | 10 ms | 18 ms | 6 ms | 25 ms |
| Transfer | 40,818 B | 40,818 B | 40,818 B | 40,818 B |
| Long tasks | 1 | 1 | 0 | 1 |
| Long-task total | 54 ms | 70 ms | 0 ms | 74 ms |

## Interaction (n = 10)

| Measure | p50 | p95 | min | max |
| --- | ---: | ---: | ---: | ---: |
| Click **Find a problem** to open dialog | 7 ms | 12 ms | 7 ms | 13 ms |

## What the numbers say

- A cold first visit transfers about 425 KB and becomes usable in about 223 ms
  on this machine. The load event adds almost nothing after that, because the
  editor is ready before the last resources settle.
- A warm reload transfers about 40.8 KB. The HTML file is 40,518 B; every
  script and style comes from the cache and reports 0 transfer bytes.
- The one cold long task is about 74 ms. It runs during boot and does not push
  the usable editor past 235 ms. A warm reload has one short long task or none
  (0–74 ms).
- The picker opens in one frame. The handler does not wait for the catalog
  request before the dialog becomes visible.

## Spread between runs

Three earlier runs on the same machine measured cold p50 204, 213 and 245 ms,
and warm p50 140, 69 and 87 ms. This run, made alone, measured cold p50 223 ms
and warm p50 155 ms. The warm samples split into two groups: the fastest reload
was 67 ms and the slowest 193 ms, so the warm median is unstable. Treat both
numbers as samples, not a budget; PF03 sets the budgets.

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
