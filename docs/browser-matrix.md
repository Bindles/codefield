# Browser matrix (QA03)

Card: **QA03 — Establish browser matrix.** Record the stable Chrome, Edge,
Firefox, Safari and Android versions, the owner, and an evidence link.

Checked: **2026-12-14**. Review every Monday; the next date is in each row.

## The matrix

| Surface | Stable version | Version source | Owner | Next check | Runs on this computer | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Chrome desktop | 160.0.8195.19 (early stable) | [Chrome 160 release notes](https://chromestatus.com/release-notes/160) | Bindles | 2026-12-21 | No — Chrome is not installed on this computer | Vendor notes only. 160 is in staged early stable; most users still get 159.0.8154.59. Run the app checks with `LAB_BROWSER_PATH` set to a Chrome binary. |
| Edge desktop | 159.0.4402.55 | [Edge stable channel notes](https://learn.microsoft.com/en-us/deployedge/microsoft-edge-relnote-stable-channel) | Bindles | 2026-12-21 | Yes — 159.0.4402.55, the installed build | [QA02 journey](tools/critical-journey.mjs), [share check](tools/share-snapshot-check.mjs), [runtime picker check](tools/runtime-picker-check.mjs) |
| Firefox desktop | 162.0 | [Firefox 162.0 release notes](https://www.firefox.com/en-US/firefox/162.0/releasenotes) | Bindles | 2026-12-21 | No — Firefox is not installed on this computer | Vendor notes only. Run the app checks with `LAB_BROWSER_PATH` set to a Firefox binary. |
| Safari desktop | 27.2 | [Safari 27.2 release notes](https://developer.apple.com/documentation/safari-release-notes/safari-27_2-release-notes) | Bindles | 2026-12-21 | No — needs a macOS device | Vendor notes only. |
| Chrome for Android | 160.0.8195.35 on Android 17 | [Chromium Dash, Android stable](https://chromiumdash.appspot.com/releases?platform=Android) and [Android 17 notes](https://developer.android.com/about/versions/17/release-notes) | Bindles | 2026-12-21 | No — needs a physical device | Vendor notes only. |

Stable versions move every two weeks for Chrome, Edge and Firefox. A row is out
of date when its next check date passes, even if the vendor page still opens.
Chrome marks the first days of a release as **early stable**, when only a small
share of users have it. The next check confirms when 160 is the fully released
build.

## What the owner does on the check date

1. Open each version source and compare the stable number with this table.
2. Run the journey on every surface that is available:
   `node tools/critical-journey.mjs` with `LAB_BROWSER_PATH` when the browser is
   not the default Edge.
3. Run `node tools/browser-matrix-check.mjs` to validate this page.
4. Update the version, the date and the evidence for each surface that moved.

## What this card does not prove

- It does not run the app on Chrome, Firefox, Safari or Android. This computer
  has Edge only. Each of those rows says so.
- A vendor version number is not app evidence. The evidence column names the
  local checks only where a local run exists.
- Hardware and OS are recorded in [startup-baseline.md](startup-baseline.md);
  this page records browser versions.

## Check

```bash
node tools/browser-matrix-check.mjs
node --test tests/browser-matrix.test.js
```

The check reads this page, requires all five surfaces, a valid version, an
`https` version source, an owner, a future next-check date and an evidence note.
On Windows it also compares the local Edge build with the recorded Edge row.
Evidence goes to `.cache/qa/browser-matrix.json`.
