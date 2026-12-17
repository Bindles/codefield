# Codefield • delivery Kanban

[Open the offline board](../app/roadmap/index.html) · [Existing verification evidence](WORKSPACE-READINESS.md) · [Demo scorecard](release-readiness.md)

Start in December 2026. Months 1–6 cover the core product. Months 7–12 deepen learning, integration and resilience. Dates are planning windows. Staffing and device access are unknown. Reforecast every two weeks from accepted work and open defects. Reserve one day in five for regressions and support. Split a card before starting if it needs more than five focused days. P0 blocks its milestone, P1 is planned, P2 is optional. Later milestones may start discovery early. No completion percentage implies release readiness.

## How agents work together

This Markdown is the source of truth. The board is a portable generated view. In the repository root run `node tools/roadmap.mjs check` and pull the latest board before choosing a Ready card. The first wave was **QA01**, **UX01**, **FS05** and **RUN01**, each on a separate surface. After that, take the next Ready card per area and keep one owner per active card. The product expansion from [live-visual-plan.md](live-visual-plan.md) is planned in the HV, PA and EC cards below. Before you edit a file, claim it with `node tools/agent-work.mjs claim <ID> <owner> <paths...>`; the rules are in [AGENT-WORKFLOW.md](AGENT-WORKFLOW.md). Check each card's section for source paths. Use one owner per card and one active card per owner. Coordinate shared file edits with the current owner. Keep a small, reversible diff. Never edit generated route chunks by hand.

- `node tools/roadmap.mjs claim QA01 alex` records ownership. Commit the claim with the card ID so the next agent can see it. Coordinate claims in a shared branch before parallel work.
- `node tools/roadmap.mjs block QA01 "Need a clean Android profile"` records the obstacle. Use `resume QA01` after resolving it.
- `node tools/roadmap.mjs review QA01 "tests/path plus evidence path and remaining risk"` hands work off. A reviewer reproduces the acceptance check and runs adjacent flows. Use `reopen QA01 "reason"` for a failed check or `done QA01 "reviewer and evidence"` after verification. Preserve findings in the PR or a linked report. Use synthetic examples and redact keys and private source.
- Add a row under the relevant heading for new work. Use space-separated prerequisite IDs or a dash. Keep ID, priority, role, dependencies, outcome and check in order. The last three optional cells store state, owner and evidence. Run `node tools/roadmap.mjs build` after direct edits and resolve any merge in this file first. Rebuild the HTML after merging. Never count Waiting or Review as delivered.

## Definition of done

Record revision, environment, repro, expected and observed behavior, before/after evidence, touched surfaces, tests, open risks and rollback. For app changes run `node tools/build-routes.js`, relevant Node tests, `npm test` and a fresh-profile browser check. Test empty, busy, loaded, failure, retry and restored sessions. Check keyboard, screen reader names, touch, reduced motion and 200% zoom. Sweep 1920×1080, 1440×900, 1280×720, 1024×768, 768×1024, 390×844, 360×780, 320×568 and landscape. Include a physical Android 14 device before signing a phone milestone. Record unavailable checks explicitly.

For each release candidate stop for data loss, unsafe execution, broken save/run/restore, inaccessible primary controls, or a blocked path without recovery. Triage daily. Reproduce against the last good build, isolate, repair with a failing-then-passing test, rerun neighboring journeys and document rollback. Weekly review focuses on learner time to first success and unresolved risks. Monthly review compares the same fixtures and devices. No score overrides a blocker.

## M1 / Dec–Jan / File foundation / app/projects.js, app/workspace-library.js, app/file-finder.js, app/folder-import.js
| ID | Priority | Role | Needs | Outcome | Acceptance | State | Owner | Evidence |
|---|---|---|---|---|---|---|---|---|
| FS01 | P0 | Data | - | Rank local files and code | Exact names beat body hits and edits invalidate cached text | Done | Codex | tests/file-finder.test.js |
| FS02 | P0 | UI | FS01 | Quick Open and navigation | Keyboard preview opens the selected Python line on phone and desktop | Done | Codex | Edge 360 and 1280, see Files walkthrough below |
| FS03 | P0 | Data | - | Recover deleted folders | Reload and restore a versioned subtree with a name collision | Done | Codex | tests/file-finder.test.js |
| FS04 | P0 | Data | FS03 | Import project copies safely | Repeated import preserves both copies and rejects excess size | Done | Codex | tests/file-finder.test.js |
| FS05 | P0 | Data | FS03 | Audit every writer | Trace Playground, Practice, Files and extension saves, flag false success paths | Done | buffy-fs05 | docs/writer-audit.md: 46 writers traced, 4 false-success paths; tools/audit-writers.mjs; 9 tests pass |
| FS06 | P0 | Data | FS05 | Make concurrent saves atomic | Race two windows at a barrier 100 times, retain both conflicting revisions | Done | buffy-fs06 | docs/concurrent-saves.md: app path 100/100, atomic 100/100, both revisions kept; 9 tests + 28 library tests pass • docs/concurrent-saves.md: app path 100/100, atomic 100/100, both revisions kept; 9 tests + 28 library tests pass; re-checked 14 Dec: both 100/100, 0 console errors |
| FS07 | P0 | UI | FS06 | Resolve divergent edits | Compare both drafts, keep either or save both and reopen after refresh | Review | buffy-fs07 | 8/8 node tests; 28/28 browser check at 1280 and 390; evidence .cache/qa/conflict-resolve.json; docs/divergent-edits.md |
| FS08 | P0 | QA | FS04 | Exercise damaged exports | Truncated, cyclic and future schemas leave existing data byte-identical | Done | buffy-fs08 | 6/6 damaged-export cases, existing data identical; 8 tests pass; 3 findings for owners • 6/6 damaged-export cases, existing data identical; 8 tests pass; re-checked 14 Dec: check and tests pass • 16 Dec: findings fixed (import guard, clear rejection messages); re-check passes 6/6 |
| FS09 | P1 | UI | FS02 | Reduce the cost of finding things | Five novices find a file from a snippet and return to editing in under 30 seconds each | Blocked | buffy-fs09 | Needs five novice participants for a measured 30-second find-and-return task; no participants are available. Unblock when five sessions are booked. |
| FS10 | P1 | Data | FS04 | Preview folder selection | List exclusions, sizes and sensitive paths before reading selected content, support deselection | Done | buffy-fs10 | docs/folder-preview.md: preview lists sizes, exclusions and sensitive files; 8 tests pass, 1280 and 390 • docs/folder-preview.md: sizes, exclusions and sensitive files before reading; 8 tests pass at 1280 and 390; re-checked 14 Dec: browser check 0 problems |
| FS11 | P1 | UI | FS02 | Manage groups of files | Keyboard range select, move, undo and restore a mixed set with collisions | Done | buffy-fs11 | docs/file-batches.md: Shift+Arrow range, Ctrl+click mixed set, 2-file move with 1 collision renamed to a-2.txt, undo restores names and parents, folder carries its child; 17/17 browser checks, 9 tests pass, 0 errors; closing a tab moves the selection • docs/file-batches.md: Shift+Arrow, Ctrl+click, 2-file move, collision a-2.txt, undo restores names and parents, folder carries child; 17/17 checks, 9 tests; re-checked 14 Dec 17/17 |
| FS12 | P1 | UI | FS03 | Compare version history | Diff renamed Unicode files, restore one snapshot and undo that restore | Done | buffy-fs12 | docs/version-compare.md: Unicode rename note, line diff, restore and undo restore; 14/14 browser checks at 1280 and 390; 12 diff tests and storage name test pass; a repeated restore offers no false undo • docs/version-compare.md: Unicode rename note, line diff, restore and undo; 14/14 checks at 1280 and 390; 12 diff tests; repeated restore offers no false undo; re-checked 14 Dec 14/14 |

## M1 / Dec–Jan / Baselines / docs/WORKSPACE-READINESS.md, tests, tools
| ID | Priority | Role | Needs | Outcome | Acceptance | State | Owner | Evidence |
|---|---|---|---|---|---|---|---|---|
| QA01 | P0 | QA | - | Freeze reproducible fixtures | Seed clean, returning and quota-bound profiles and run each twice with identical outcomes | Done | buffy-qa01 | tools/seed-profiles.mjs: 3 profiles x 2 runs identical, 0 errors; tests/qa-profiles.test.js 12 pass; docs/qa-fixtures.md • reviewed by buffy-audit; seed-profiles 3 profiles x 2 runs identical, 0 errors; 12 tests pass |
| UX01 | P0 | Design | - | Map the first session | Observe five new users opening a project, running an example and recovering from an error, rank friction by time lost | Blocked | buffy-ux01 | tools/first-session-map.mjs: 20/20 steps at 1280 and 390 widths; tests 6 pass; docs/first-session-map.md; five real user sessions still open • Automated proxy delivered; five real user sessions still required • Need five real user sessions; no people available in this workspace |
| UX02 | P1 | Design | UX01 | Simplify navigation labels | Card-sort navigation with beginners, reach Files, Docs and Practice in two choices each |
| QA02 | P0 | QA | QA01 | Automate the critical journey | Capture trace, screenshot, console errors and failed requests for edit, run, save, restore and retry | Done | buffy-qa02 | 12/12 journey steps, 12 screenshots + 3 traces, 0 errors; 8 tests pass; docs/critical-journey.md • 12/12 journey steps, 12 screenshots and 3 traces, 0 errors; 8 tests; re-checked 14 Dec 12/12 |
| QA03 | P0 | QA | QA01 | Establish browser matrix | Record stable Chrome, Edge, Firefox, Safari and Android versions, owners and evidence links | Done | buffy-qa03 | docs/browser-matrix.md: 5 surfaces with stable version, owner, next check and evidence link; only Edge is installed, so four rows are vendor facts, not app tests; matrix check and 6 tests pass |
| PF01 | P0 | Perf | QA01 | Measure startup and interaction | Record 20 cold and warm samples, p50 and p95, transfer bytes and long tasks on named hardware | Done | buffy-pf01 | docs/startup-baseline.md: 20 cold + 20 warm, picker 10/10; 14 Dec quiet run p50 192/94 ms, p95 209/148 ms; 428/41 KB transfer; long tasks 1/0; Edge 159, i7-12700KF; 8 tests pass |
| SEC01 | P0 | Security | - | Draw trust boundaries | Map code, book, key, extension and storage data flows with threat, mitigation and owner per boundary | Done | buffy-sec01 | 9 boundaries; 830 files, 0 secrets, 41 origins; 12 tests pass; docs/trust-boundaries.md • 9 boundaries; 830 files scanned, 0 secrets, 41 origins, 0 unknown; 12 tests; re-checked 14 Dec: scan passes |
| OPS01 | P1 | Ops | QA01 | Make builds reproducible | Two clean builds serve the same routes with no missing hashed assets | Done | buffy-ops01 | 39 routes, 118 files, two builds identical, 118/118 served byte-identical; blog hero now uses a tracked capture; docs/build-reproducibility.md • docs/build-reproducibility.md: 39 routes, 118 files; re-checked 14 Dec: two clean builds identical, 118/118 served byte-identical |

## M1 / Dec–Jan / Execution / app/workspace-editor.js, app/algorithm-run.js, app/practice.js, server.js
| ID | Priority | Role | Needs | Outcome | Acceptance | State | Owner | Evidence |
|---|---|---|---|---|---|---|---|---|
| RUN01 | P0 | Runtime | - | Reproduce manual and auto-run races | Log run ID, revision and final output for double click, slow run, rapid edit and language change on both surfaces | Done | buffy-run01 | docs/run-races.md: 9/9 browser cases, 0 stale after RUN02, 0 incomplete; 12 tests pass |
| RUN02 | P0 | Runtime | RUN01 | Unify run ownership | Manual Run cancels pending auto work, stale responses never replace newer output in 100 reordered runs | Done | buffy-run02 | docs/run-ownership.md: 100/100 reordered completions; 9/9 race cases guarded, 0 stale, 0 incomplete; 21 tests pass • docs/run-ownership.md: 100/100 reordered completions; 9/9 race cases guarded, 0 stale; 21 tests; re-checked 14 Dec: check passes |
| RUN03 | P0 | UI | RUN02 | Keep results stable | Preserve previous output while busy, show stale status, announce completion once, film without blank frames |
| RUN04 | P0 | Runtime | RUN02 SEC01 | Bound resource use | Loop, huge output, offline worker and timeout each yield a stoppable run and successful retry |
| RUN05 | P0 | Runtime | RUN01 | Establish runtime registry | Every offered language has a checked provider, availability reason, docs and recovery path | Done | buffy-run05 | docs/runtime-registry.md: picker renders all 11 registry rows with availability, docs, reason and recovery; ?runtime=python and csharp survive a reload; 80/80 browser checks, dialog also fits 390; 15 tests pass; no console error on any load • docs/runtime-registry.md: picker renders all 11 registry rows; ?runtime=python and csharp survive a reload; 80/80 browser checks, 15 tests pass |
| RUN06 | P0 | Runtime | RUN05 | Repair cold runtime loading | Simulate missing WASM, blocked CDN and bad cache, retry after reconnect without losing source |
| RUN07 | P0 | QA | RUN04 RUN06 | Exercise all execution routes | Publish pass, error, timeout and recovery evidence per supported language per surface |
| RUN08 | P1 | UI | RUN03 | Explain execution state | Distinguish compile, running, stopped, timeout and unsupported without focus theft or color dependence |

## M2 / Jan–Feb / Shared shell / app/field-playground.css, app/practice-workspace.css, app/projects.html
| ID | Priority | Role | Needs | Outcome | Acceptance | State | Owner | Evidence |
|---|---|---|---|---|---|---|---|---|
| UI01 | P0 | Design | UX01 | Define shared visual tokens | Compare Trails, Files and Practice side by side, document contrast, spacing, type, focus, orange actions and category hues |
| UI02 | P0 | UI | UI01 UX02 | Unify the navigation rail | Toggle on every route, retain choice, shift content without covering controls and return focus on close |
| UI03 | P0 | UI | UI02 | Stabilize split panes | Drag continuously from 2560 to 320 and back, no oscillation, negative widths or clipped run controls |
| UI04 | P0 | UI | UI03 | Repair collapsed panels | Collapse statement, editor and results in every order, free residual space and restore exact widths |
| UI05 | P1 | Design | UI04 | Tune motion and density | Transient tabs vanish within 300 ms, reduced motion skips transition, no input delay under animation |
| UI06 | P0 | UI | UI03 | Preserve phone context | Keep code and results visible where readable, one tap restores either pane and cursor with soft keyboard open |
| UI07 | P0 | QA | UI06 QA03 | Check zoom and rotation | At 200% and after rotation reach all primary actions with no document-wide horizontal scroll |
| UI08 | P1 | UI | UI01 | Unify empty and error states | Every empty panel explains one next action, back preserves previous filters and input |
| UI09 | P0 | UI | UI02 | Make dialogs predictable | Escape closes only topmost dialog, focus returns, background controls are inert and reopen is clean |
| UI10 | P1 | Design | UI01 | Polish ultrawide layouts | Inspect 1920, 2560 and 3440 at three scales, keep prose readable and editor width user-controlled |
| UI11 | P1 | UI | - | Close wide desktop gaps on the four learning surfaces | Playground, Learn, Practice and Book Studio hold their shape from 1024 to 3440 px with no sideways scroll, readable prose and one clear way back from a collapsed Practice rail | Done | buffy-ui11 | Wide pass at 1024, 1440, 1920, 2560 and 3440: no sideways overflow; Learn shell 1540px; Book lead fills its column and the empty shelf is a wide row; Practice shell 1840px on ultrawide and the collapsed rail returns with a pulsing Search tab; practice-rail 28/28, playground-rail 19/19, book-ai 45/45, free-ai-nudge 23/23, check-workspace-layout all sections pass; the header also fits at 320px |

## M2 / Jan–Feb / Practice and LeetCode / app/practice.js, app/field-problems.js, app/problem-trails.html
| ID | Priority | Role | Needs | Outcome | Acceptance | State | Owner | Evidence |
|---|---|---|---|---|---|---|---|---|
| LC01 | P0 | UI | RUN02 | Bind scores to source | Partial, pass, exception, skipped and stale fixtures each report correct denominator and next action |
| LC02 | P0 | UI | LC01 | Show the first mismatch | Show input, expected, actual and differing index for nested arrays, long strings and null values |
| LC03 | P0 | UI | LC01 | Clarify success | Separate example pass from external acceptance, explain what remains and link to the correct challenge |
| LC04 | P0 | Data | FS05 LC01 | Preserve problem drafts | Switch two languages and a variant, refresh and return to each distinct draft, cursor and last run |
| LC05 | P1 | Learning | LC02 | Add progressive hints | Three graduated hints on ten common problems reveal one idea at a time without replacing code |
| LC06 | P1 | UI | UI01 | Unify Find your next challenge | Filter by technique, status and difficulty, open and return at same scroll position |
| LC07 | P0 | UI | UI04 LC02 | Keep the retry loop visible | Minimize statement, fail, jump to code, correct and rerun using keyboard only at each width |
| LC08 | P1 | QA | LC04 LC07 | Verify extension round trip | Import an example, change tabs, reopen the right revision, cancel external submission without data loss |
| LC09 | P1 | Learning | LC03 LC06 | Connect Trails progress | Complete a round, solve an example and return, credit once and suggest a relevant unsolved task |
| LC10 | P0 | QA | LC03 LC04 LC07 RUN07 | Sign off practice essentials | Ten sampled problems per supported execution route have reproducible run, edit, retry and recovery evidence |

## M3 / Feb–Mar / Storage and speed / app/workspace-library.js, app/file-manager.js, app/file-finder.js
| ID | Priority | Role | Needs | Outcome | Acceptance | State | Owner | Evidence |
|---|---|---|---|---|---|---|---|---|
| DB01 | P0 | Data | FS06 FS08 | Prototype transactional storage | Benchmark IndexedDB at 100, 1000 and 10000 files, document schema, compatibility and rollback | Review | buffy-db01 | 12/12 node tests; 35/35 browser checks at 100/1000/10000 files, 0 console errors; evidence .cache/qa/transactional-storage.json; docs/transactional-storage.md |
| DB02 | P0 | Data | DB01 | Migrate without losing history | Interrupt every migration step, resume, compare hashes and retain a readable pre-migration backup |
| DB03 | P0 | UI | DB02 | Surface storage pressure | Show usage, cleanup preview and export on quota failure, successful retry clears warning |
| DB04 | P1 | Perf | DB02 PF01 | Move large searches off main thread | On the reference device 10000-file warm searches return p95 under 100 ms, ignore stale queries |
| DB05 | P1 | UI | DB04 | Virtualize deep trees | Render 10000 entries with bounded DOM, preserve focus and keyboard movement past viewport |
| DB06 | P1 | Data | DB02 | Make backups portable | Round-trip paths, versions, pins, languages and checksums across browsers, list excluded data |  | buffy | Partial: v2 backup with CRC32 checksum and excluded-data list; v1 import; browser round-trip and tampered-file rejection pass 16 Dec; cross-browser and full path/version/pin round-trips still open |
| DB07 | P0 | QA | DB03 DB06 FS07 | Drill disaster recovery | Simulate eviction, corruption, simultaneous edits and crash during restore, publish recovery procedure |
| DB08 | P1 | UI | DB05 | Add saved searches | Save query, pin, rename and share filters across compact picker and Files, clear all from keyboard |

## M3 / Feb–Mar / Inclusive interaction / app/workspace-editor.js, app/projects.js, tests
| ID | Priority | Role | Needs | Outcome | Acceptance | State | Owner | Evidence |
|---|---|---|---|---|---|---|---|---|
| AX01 | P0 | QA | UI09 QA03 | Audit keyboard routes | Traverse every primary journey with Tab, arrows, Escape and Enter, record traps and missing names |
| AX02 | P0 | UI | AX01 | Repair tree semantics | One tab stop, roving focus, correct expansion and selection announcements through delete and restore |
| AX03 | P0 | UI | AX01 RUN03 | Announce meaningful changes | NVDA and TalkBack report result, count, failure and recovery once without reading every keystroke |
| AX04 | P0 | Design | UI01 | Check contrast and touch | Verify text 4.5 to 1, essential controls 3 to 1, 44 px primary touch targets and visible forced-color focus |
| AX05 | P1 | UI | AX01 | Support composition and RTL | Compose CJK text, Arabic names and emoji without unintended Run, completion or cursor jump |
| AX06 | P0 | QA | AX02 AX03 AX04 UI07 | Confirm accessibility fixes | Record assistive technology, keyboard and touch passes with unresolved barriers listed by severity |

## M4 / Mar–Apr / Methods and documentation / app/method-dock.js, app/method-info.js, app/language-reference.html
| ID | Priority | Role | Needs | Outcome | Acceptance | State | Owner | Evidence |
|---|---|---|---|---|---|---|---|---|
| DOC01 | P0 | Learning | RUN05 | Inventory method coverage | Generate missing and duplicate signatures, source URLs and language version gaps per runtime | Done | buffy-doc01 | docs/method-inventory.md: all 11 runtimes covered (7 static catalogs, Ruby JSON 994 rows, Go/C/Elixir operation tables); 2460 rows, 1464 signed, 996 missing signatures listed, 418 source URLs, 994 Ruby labels, 0 versions, 0 duplicates; --check drift gate and 7 tests pass • docs/method-inventory.md: all 11 runtimes; 2460 rows, 1464 signed, 996 missing signatures listed, 418 source URLs, 994 Ruby labels, 0 versions, 0 duplicates; --check and 7 tests pass |
| DOC02 | P0 | Data | DOC01 | Define a shared method record | Store receiver, arguments, return, mutation, errors, example, related methods, provenance and checked date |
| DOC03 | P0 | Learning | DOC02 | Validate high-use descriptions | Verify top 25 operations per language against versioned primary references and execute examples where supported |
| DOC04 | P0 | UI | DOC02 UI03 | Teach through autocomplete | Each candidate shows a useful summary, signature and type, expansion preserves cursor and selection |
| DOC05 | P1 | UI | DOC04 | Fit text to actual space | Long generics and translated labels truncate at container width, full text available on touch and keyboard |
| DOC06 | P1 | UI | DOC04 | Expose the receiver chain | Select nested expressions, navigate parent and child operations and return without losing draft |
| DOC07 | P0 | UI | DOC02 | Connect references across languages | From Ruby method open full topic, change language, browse index, Back restores method and scroll |
| DOC08 | P1 | Learning | DOC07 | Offer concise and deep reading | Switch summary, examples and full reference in place, retain topic and mark external sources |
| DOC09 | P1 | Ops | DOC03 | Detect stale references | Scheduled audit flags changed signatures, broken anchors and removed pages with owner and fallback |
| DOC10 | P0 | QA | DOC03 DOC04 DOC07 | Verify learning journeys | Run a documented example, inspect result, reopen source unchanged for every supported language |
| DOC11 | P1 | UI | DOC08 | Improve offline reading | Previously viewed pages reopen offline with version and freshness, uncached pages offer recovery |

## M4 / Mar–Apr / Visual learning / app/execution-scene.js, app/workspace-editor.js, app/method-dock.js
| ID | Priority | Role | Needs | Outcome | Acceptance | State | Owner | Evidence |
|---|---|---|---|---|---|---|---|---|
| VIS01 | P1 | Runtime | RUN02 | Define step events | Tie source revision, call, return and mutation to deterministic trace IDs and limits |
| VIS02 | P1 | UI | VIS01 DOC06 | Add deep exploration mode | Third view links input, call chain and resulting value to source line and returns to method selection |
| VIS03 | P1 | UI | VIS02 | Expand trace without crowding editor | Open large inspector, scrub forward and back, close to previous focus, step and code |
| VIS04 | P1 | Learning | VIS01 | Explain value changes | Compare before and after for alias, branch, loop and recursion fixtures with textual equivalents |
| VIS05 | P1 | Perf | VIS03 | Bound trace memory | Replay 10000 steps with capped retained events, indicate truncation and release memory on close |
| VIS06 | P1 | QA | VIS04 VIS05 | Verify visual truth | Compare rendered values with recorded execution for ten lessons, mark inferred steps explicitly |

## M5 / Apr–May / Quality and hardening / server.js, tests, tools/build-routes.js
| ID | Priority | Role | Needs | Outcome | Acceptance | State | Owner | Evidence |
|---|---|---|---|---|---|---|---|---|
| PF02 | P0 | Perf | PF01 OPS01 | Trim critical assets | Defer unused languages and rare inspectors, record transfer diff and no missing first action | Review | buffy-pf02 | Boot graph 274.5 -> 265.6 KiB and entry 109.6 -> 104.5 KiB: non-JS tokenizers, backup and run cheer now load on demand; cold-load transfer 7,944 -> 7,952 B with 0 subresources; perf:budget 6/6 pass; lazy-tokenizers + related tests 54/54; tools/asset-trim-check.mjs 33/33 (.cache/perf/asset-trim.json); docs/critical-assets.md; npm run build ok. |
| PF03 | P0 | Perf | PF02 | Set performance budgets | On agreed midrange profile p75 LCP under 2.5 s, CLS under 0.1 and interaction latency under 200 ms |
| PF04 | P0 | Perf | PF02 | Catch editor leaks | Switch 100 files and languages, retained editors plateau and exactly one toolset remains after close |
| PF05 | P1 | Perf | PF03 | Warm runtimes selectively | Show first and repeat execution timings, metered and low-memory modes skip speculative downloads |
| SEC02 | P0 | Security | SEC01 RUN04 | Review execution isolation | Document provider privileges, cleanup, network policy and resource-limit checks using controlled fixtures |
| SEC03 | P0 | Security | SEC01 FS10 | Protect imported content | Treat filenames, markdown, pasted code and book content as untrusted, confirm previews cannot execute scripts | Review | buffy-sec03 | Fixes: sanitizeHtml escapes unclosed tags; book-parser HTML import uses inert DOMParser (hostile HTML ran a script before); Learn sidebar track titles use textContent. tests/untrusted-content.test.js 6/6; tools/untrusted-content-check.mjs 33/33 (.cache/security/untrusted-content.json); related suites 105/105; docs/untrusted-content.md; npm run build ok. |
| SEC04 | P0 | Security | SEC01 | Minimize sensitive data | Confirm exports, diagnostic bundles, logs and opt-in measurements omit keys, source and personal paths by default | Review | buffy-sec04 | 8/8 node tests; 18/18 check incl live Go panic shows <work>/main.go; 507 app files 0 tracking hits; evidence .cache/security/sensitive-data.json; docs/sensitive-data.md |
| SEC05 | P1 | Ops | SEC02 | Review dependency lifecycle | Record licenses, pinned assets, audit exceptions and repeatable update and rollback steps |
| OPS02 | P0 | Ops | OPS01 RUN06 | Survive interrupted updates | Upgrade with open tabs, offline assets and failed chunk fetch, recover without losing edits |
| OPS03 | P1 | QA | OPS02 | Validate offline essentials | Start cached workspace offline, edit, search, save and reconnect with accurate runtime availability |
| OPS04 | P0 | Ops | SEC04 QA02 | Provide local diagnostics | Copy redacted error details, trace ID, version and recovery steps without transmitting data |

## M6 / May–Jun / Core acceptance / README.md, docs/WORKSPACE-READINESS.md, tests
| ID | Priority | Role | Needs | Outcome | Acceptance | State | Owner | Evidence |
|---|---|---|---|---|---|---|---|---|
| G01 | P0 | QA | LC10 DB07 DOC10 AX06 | Run the complete learner journey | Open folder, edit, run, diagnose, read docs, pass examples, save, close and resume across the device matrix |
| G02 | P0 | Design | G01 FS09 | Repeat usability study | At least nine of ten testers independently find a file, fix an example and resume, log all failures |
| G03 | P0 | QA | PF03 PF04 SEC02 SEC03 SEC04 OPS02 OPS04 | Exercise failure matrix | Cold cache, offline, bad runtime, quota and failed update all end with safe recovery and readable work |
| G04 | P0 | Ops | G01 G03 | Rehearse upgrade and rollback | Stage prior and candidate builds, retain both storage formats, restore a sampled library and record recovery time |
| G05 | P0 | Learning | G02 G03 | Align website and onboarding | Verify every public claim against tested capability and publish known limitations, privacy and recovery guide |
| G06 | P0 | QA | G04 G05 | Decide core release | Attach dated evidence for every core P0, no open blockers, named rollback owner and explicit ship or hold decision |
| G07 | P1 | Ops | G06 | Review the first two weeks | Compare support themes, failure counts and timings against baseline and reprioritize extension work |

## M7 / Jun–Jul / Book ingestion / app/book-document.js, app/book-parser.js, app/book-studio.js
| ID | Priority | Role | Needs | Outcome | Acceptance | State | Owner | Evidence |
|---|---|---|---|---|---|---|---|---|
| BK01 | P1 | Design | UX01 | Define a lesson quality rubric | Compare a hand-built chapter against import on headings, code fidelity, exercises, references and pacing |
| BK02 | P1 | Data | BK01 SEC03 | Recover book structure | Test single and two-column PDFs with headers, code blocks and footnotes, preserve source page anchors |
| BK03 | P1 | Data | BK02 | Normalize more formats | Import owned EPUB, DOCX, Markdown and text fixtures with tables and code, flag unsupported input before conversion |
| BK04 | P1 | UI | BK02 | Correct scans and OCR | Mark uncertain lines, compare source and extraction, fix indentation and rerun a selected page |
| BK05 | P1 | UI | BK03 | Preview the course map | Merge, split, rename and reorder chapters before publish, undo and resume after closing |
| BK06 | P1 | Data | BK05 DB02 | Checkpoint long imports | Cancel midway through a 300-page sample, restart at last completed page without duplicate work |
| BK07 | P1 | QA | BK04 BK06 | Verify extraction fidelity | Publish page, paragraph and runnable-snippet fidelity by format, expose unreadable sections |

## M8 / Jul–Aug / Agent tutoring / app/book-agent.js, app/book-code-lab.js, app/book-progress.js
| ID | Priority | Role | Needs | Outcome | Acceptance | State | Owner | Evidence |
|---|---|---|---|---|---|---|---|---|
| AI01 | P0 | Security | SEC04 BK01 | Require informed provider choice | Show provider, pages, cost limits and transmitted fields, cancellation sends nothing |
| AI02 | P1 | Runtime | AI01 | Support optional Gemini and offline fallback | Missing key, quota or disconnect offers labeled local lesson generation without silent provider changes |
| AI03 | P1 | Learning | AI02 BK05 | Generate grounded chapter plans | Every objective and exercise links back to source passages, unsupported content flagged for review |
| AI04 | P1 | Learning | AI03 RUN07 | Turn examples into practice | Generate predict, run, modify and explain exercises with tested solutions and progressive hints |
| AI05 | P1 | UI | AI03 | Give authors editorial control | Review proposed changes as diffs, lock approved content, regenerate one lesson and undo |
| AI06 | P1 | Security | AI03 | Keep document text separate from instructions | Controlled instruction-like passages cannot change provider, page scope or invoke actions |
| AI07 | P1 | QA | AI04 AI05 AI06 BK07 | Test book-only learning | Learners complete an imported chapter offline without other course content and resume missed exercises |

## M9 / Aug–Sep / UP and translation / app/algorithm-translate.js, app/language-reference.html, tests
| ID | Priority | Role | Needs | Outcome | Acceptance | State | Owner | Evidence |
|---|---|---|---|---|---|---|---|---|
| UP01 | P1 | Runtime | RUN07 | Declare supported language pairs | Matrix identifies exact, approximate and unavailable conversions with examples for each category |
| UP02 | P1 | Runtime | UP01 | Preserve structure in translation | Trace expressions, functions, loops and branches through a source map and flag unsupported constructs |
| UP03 | P1 | Runtime | UP02 | Add reverse translation checks | Round-trip test fixtures and compare behavior for empty input, overflow, Unicode and mutation |
| UP04 | P1 | UI | UP02 UI03 | Link both code panes | Select either side, highlight matching span, preview changes and apply as a reversible version |
| UP05 | P1 | Learning | RUN07 DOC02 | Explain diagnostics consistently | Show original diagnostic, plain-language cause and next action for Rust, Python and JavaScript fixtures |
| UP06 | P1 | Runtime | UP05 | Offer fast provisional checks | Compiled-language preflight is marked provisional and reconciles with compiler results by revision |
| UP07 | P2 | Runtime | UP05 | Explore strict interpreted checks | Opt-in type checks explain unsupported inference and never change normal runtime behavior |
| UP08 | P1 | QA | UP03 UP04 UP06 | Validate paired learning | Keyboard-switch direction, compare outputs, undo and reopen source, never report unverified equivalence |

## M10 / Sep–Oct / Scene Lab / app/scene-lab, app/execution-scene-model.js, app/workspace-library.js
| ID | Priority | Role | Needs | Outcome | Acceptance | State | Owner | Evidence |
|---|---|---|---|---|---|---|---|---|
| SC01 | P1 | Design | VIS06 | Choose a useful scene workflow | Prototype a graph traversal and a simulation with five learners, select the clearer exercise |
| SC02 | P1 | Data | SC01 DB02 | Bind scripts by stable file ID | Rename, move, trash and restore scripts with explicit missing-link state and relink action |
| SC03 | P1 | UI | SC02 | Attach behavior to objects | Drag or keyboard-assign a script, inspect typed values, validate edits and undo |
| SC04 | P1 | Runtime | SC03 SEC02 | Run scenes safely | Start, pause, step, reset and stop runaway scripts, isolate scene state between runs |
| SC05 | P1 | UI | SC04 VIS03 | Connect scene to code | Pick an object to inspect its state and jump to last writer, return to exact frame |
| SC06 | P2 | Learning | SC05 | Package reusable scene lessons | Export a self-contained example with assets and instructions and replay on a clean profile |

## M11 / Oct–Nov / Portability and service / app/file-manager.js, app/workspace-library.js, server.js
| ID | Priority | Role | Needs | Outcome | Acceptance | State | Owner | Evidence |
|---|---|---|---|---|---|---|---|---|
| SY01 | P1 | Design | DB07 G07 | Decide sync scope | Compare local-only, user-selected folder and hosted sync on cost, consent, offline use and recovery |
| SY02 | P2 | Data | SY01 | Pilot opt-in folder linking | Preview changes, revoke access, handle external rename and preserve local edits on conflict |
| SY03 | P2 | Security | SY01 | Review hosted sync feasibility | Document identity, access, retention, deletion and operating cost, record go or defer decision |
| SY04 | P1 | QA | DB06 OPS03 | Rehearse cross-device transfer | Export on desktop, restore on phone and return without path or version loss |
| SY05 | P1 | UI | LC08 | Improve extension handoff | Detect stale extension, explain compatibility and recover disconnected drafts locally |
| SY06 | P1 | Learning | DOC09 AX05 | Pilot localization | Translate core journeys into a second locale, test plural rules, long labels, dates and fallback |

## M12 / Nov–Dec / Final certification / README.md, docs, tests, tools
| ID | Priority | Role | Needs | Outcome | Acceptance | State | Owner | Evidence |
|---|---|---|---|---|---|---|---|---|
| REL01 | P0 | QA | G06 | Freeze supported scope | Trace each shipped feature to owner, tests, availability, fallback and docs, hide experiments by default |
| REL02 | P0 | Perf | REL01 | Repeat long-session profiling | Two-hour edit, search, run and lesson session meets budgets with no growing detached editors |
| REL03 | P0 | QA | REL01 | Verify supported expansions | Each enabled Books, UP, Scene and sync feature passes its milestone evidence or is disabled |
| REL04 | P0 | Security | REL01 | Recheck privacy and permissions | Verify data removal, no silent uploads, dependency inventory and user-controlled diagnostics |
| REL05 | P0 | Design | REL03 | Perform final visual review | Compare every supported surface, state and size to approved tokens, resolve clipped controls and dead ends |
| REL06 | P0 | Ops | REL02 REL04 REL05 | Run staged rollout rehearsal | Exercise partial release, incident alert, rollback and restored session, document decision thresholds |
| REL07 | P0 | Learning | REL05 | Finish public handoff | Publish verified getting started, keyboard map, migration guide, language table, changelog and support path |
| REL08 | P0 | QA | REL06 REL07 | Record release decision | Attach signed test matrix, unresolved limitations and rollback evidence, ship only with all enabled gates passed |

## M2 / Jan–Feb / Live visual core / app/workspace-editor.js, app/execution-scene.js, app/run-journal.js
| ID | Priority | Role | Needs | Outcome | Acceptance | State | Owner | Evidence |
|---|---|---|---|---|---|---|---|---|
| HV01 | P0 | Runtime | RUN02 | Re-run a keystroke in under 50 ms | 20 bursts on 200-line Python and JavaScript files show p95 result latency under 50 ms with no stale apply |
| HV02 | P0 | Growth | - | Share a read-only visual snapshot | A copied link restores code, language and step state in a fresh profile and cannot edit the shared work | Done | buffy-hv02 | docs/share-snapshot.md: 17/17 browser checks at 1280 and 390, 183-char payload, read-only viewer; 8 tests pass • docs/share-snapshot.md: 17/17 browser checks at 1280 and 390, 183-char payload, read-only viewer; 8 tests pass; HV03 embed adds 24/24 at 320-1024 |
| HV03 | P1 | Growth | HV02 | Embed a snapshot for authors | An iframe shows the same snapshot at 320 to 1024 px with no account and no console error | Done | buffy-hv03 | docs/snapshot-embed.md: iframe shows the same code, language and step at 320/480/768/1024 with no action row or form control; Copy embed code with a selected read-only fallback; 28/28 browser checks, 11 tests pass, 0 errors • docs/snapshot-embed.md: iframe same code/language/step at 320/480/768/1024, no account or form; Copy embed code; 28/28 checks, 11 tests; re-checked 14 Dec 28/28 |
| HV04 | P1 | Runtime | RUN05 | Add a SQL cell | A SQL cell runs SQLite in a worker, renders a result table and stops a runaway query at the timeout |
| HV05 | P1 | Runtime | RUN05 | Add a TypeScript preview | TypeScript strips types in the worker, runs the JavaScript and reports a type error on its line |
| HV06 | P1 | Runtime | VIS02 VIS04 | Paint memory and ownership state | A Rust and a JavaScript fixture show boxes, references and Rust borrow state at each step with no invented value |
| HV07 | P1 | Runtime | RUN05 RUN02 | Stream trace diffs from the companion | A Go and a Rust run stream step diffs from the local companion and the UI paints them within 100 ms of each compile |

## M7 / Jun–Jul / Paid platform / server/billing.js, app/entitlements.js, app/tracks, docs
| ID | Priority | Role | Needs | Outcome | Acceptance | State | Owner | Evidence |
|---|---|---|---|---|---|---|---|---|
| PA01 | P0 | Business | - | Define free and Pro entitlements | A matrix maps every gated feature to free or Pro and names the check that enforces it | Done | buffy-pa01 | docs/entitlements.md: 14 features, 8 free, 6 Pro, every gate tied to a card; 11 tests pass • docs/entitlements.md: 14 features, 8 free, 6 Pro, every gate tied to a card; 11 tests; re-checked 14 Dec: matrix consistent |
| PA03 | P0 | Design | UX01 | Choose the flagship track | Five learners compare two outlines and pick one; the outline lists 15 to 20 modules |
| PA02 | P0 | Business | PA01 SEC04 | Add checkout and webhooks | A test-mode checkout grants Pro once, a replay adds nothing and a refund removes it |
| PA04 | P0 | Learning | PA03 PA01 | Author Track 1 modules | 15 to 20 modules each run, fail, recover and pass on a clean profile |
| PA05 | P0 | Runtime | VIS01 RUN07 | Assert intermediate visual state | A wrong mid-run value fails the check with the step, the expected value and the actual value |
| PA06 | P1 | Learning | AI01 AI02 PA02 | Host a mentor without user keys | A Pro learner with no key gets a grounded reply and a clear error when the quota ends |
| PA07 | P1 | Business | PA02 PA04 | Issue completion certificates | A completed track issues one certificate, verifiable by id, and an email change does not alter it |
| PA08 | P1 | Data | SY03 SY04 PA02 | Sync Pro progress | Two devices restore the same track state with one conflict path and no lost attempt |

## M11 / Oct–Nov / Ecosystem / app/embed, app/tracks, docs
| ID | Priority | Role | Needs | Outcome | Acceptance | State | Owner | Evidence |
|---|---|---|---|---|---|---|---|---|
| EC01 | P1 | Learning | PA04 | Add the next two tracks | Two new tracks ship the same module shape and pass the track check on a clean profile |
| EC02 | P1 | Growth | HV03 | Give authors an embed kit | A copy-paste snippet with a theme option loads in a blog page and reports its height to the host |

## M2 / Jan–Feb / AI workflow visualization (experimental) / app/ai-run-model.js, app/ai-run-view.js, app/ai-run.css, app/ai-workflow.html, docs/ai-workflow-visualization.md
| ID | Priority | Role | Needs | Outcome | Acceptance | State | Owner | Evidence |
|---|---|---|---|---|---|---|---|---|
| AW01 | P1 | Design | - | Write the experimental spec and tasklist | The spec names the event model, surfaces, demo, safety, performance, accessibility, rollout and 13 tasks; no app code changes | Done | buffy-aw01 | docs/ai-workflow-visualization.md |
| AW02 | P1 | Data | AW01 | Build the run event model | Validates v1 events, rejects unknown kinds, tolerates duplicates, out-of-order and gaps, caps 500 events and 200 steps, redacts paths and secrets; tests pass | Done | buffy-aw02 | docs/ai-workflow-visualization.md §7.11; app/ai-run-model.js; 27/27 tests in tests/ai-run-model.test.js; v1 validation, 500/200 caps, redaction, selectors • re-checked 15 Dec: 27/27 tests pass; 0 forbidden keys or paths in snapshot |
| AW03 | P1 | UI | AW02 | Build the fixture and demo player | 8 deterministic steps; play, pause, step, restart and speed; 0 external requests; 0 console errors; reduced motion works | Done | buffy-aw03 | docs/ai-workflow-visualization.md §9.7; app/ai-run-fixture.js + app/ai-run-demo.js; 11/11 tests in tests/ai-run-demo.test.js (fixture 8 steps / 28 events, player controls, reduced motion, 0 network APIs / console errors) • re-checked 15 Dec: 11/11 demo tests + 27/27 model tests pass; deterministic fixture and player verified |
| AW04 | P1 | UI | AW02 | Build the view shell, Now card and simple step list | All states render; Now card updates in place; simple step list; 320 and 1440 px; no layout shift; screen-reader label | Done | buffy-aw04 | docs/ai-workflow-visualization.md §8.12; app/ai-run-view.js + app/ai-run.css; 6/6 view tests, 49/49 total AI workflow tests; tools/ai-run-view-check.mjs 13 states at 1440/320 px with 0 px Now-card shift, 44 px controls, 0 overflow, 0 external requests, 0 console errors; interactive controls and Review/Retry pass • re-checked 15 Dec: 49/49 tests and view browser check pass at 1440 and 320 px |
| AW05 | P1 | UI | AW04 | Build the detail drawer and advanced timeline | Keyboard and screen-reader support; 500 events; virtualized above 100; focus returns after close | Done | buffy-aw05 | AW05 detail drawer + advanced timeline in app/ai-run-view.js/.css: listbox aria-activedescendant options, Enter opens, Escape/Close returns focus to listbox, heading focus on open, filters, Follow, 500-event/124-step run virtualized to 16-row window with 320px clamp; diff gated by code privacy + Show code + non-sensitive; Copy path feedback; 52 tests, ai-run-detail-check, ai-run-view-check, ai-workflow-check, build-repro pass. • All acceptance checked by node --test tests/ai-run-*.test.js (52/52), node tools/ai-run-detail-check.mjs (problems []), node tools/ai-run-view-check.mjs, node tools/ai-workflow-check.mjs and node tools/build-repro-check.mjs --base http://127.0.0.1:8765 (40 routes/119 files identical); audit findings fixed and rechecked. |
| AW06 | P1 | UI | AW04 | Build the work map | Files as nodes; read and write edges; test badges; list fallback below 760 px; deterministic layout | Done | buffy-aw06 | AW06 work map in app/ai-run-view.js/.css: deterministic sorted SVG nodes, read edges dashed into hub, write edges solid out, test badges, current ring+label, hidden file list, grouped Read/Written/Tested phone list below 760px, 12-node cap with full lists; 55 tests; work-map check 1440/760/759/320; detail/view/workflow checks and build-repro pass. • All acceptance checked: node --test tests/ai-run-*.test.js 55/55, node tools/ai-run-work-map-check.mjs (problems []), ai-run-detail-check, ai-run-view-check, ai-workflow-check and build-repro (40 routes/119 files identical) pass; deterministic 40 updates avg 0.87ms max 1.3ms. |
| AW07 | P1 | UI | AW02 AW03 AW04 | Add the demo route and flag | `?aiwork=1` loads the thin demo (Now card + simple step list); default off; no navigation change; lazy load; 0 external requests; existing routes unchanged | Done | buffy-aw07 | Lazy demo route app/ai-workflow.html + controller app/ai-workflow.js; flag ?aiwork=1 loads hashed CSS/JS via isolated buildAiWorkflowDemo (2 assets, 0 external/console/failed); flag off 0 demo assets/modules/view DOM; controls + Space/arrows/Home/End + Review focus; 320/1440 no overflow, 44px controls, 0px Now height spread; 49 tests pass; build-repro 40 routes/119 files identical and served. • All acceptance checked: node tools/ai-workflow-check.mjs passed (problems []), node --test tests/ai-run-*.test.js 49/49, node tools/build-repro-check.mjs --base http://127.0.0.1:8765 passed; existing HTML/nav/catalog do not reference demo. |
| AW08 | P1 | UI | AW07 | Add the chat work card | Flag off is unchanged; flag on shows request, route, first delta and finish; no fake steps; answer unchanged | Done | buffy-aw08 | AW08 chat work card in app/ai.js, app/ai-run-adapter.js and app/ai-run-card.js: flag-off chat unchanged; flag-on lazy loads card chunk and ai-run.css; emits request, route, first delta (stream) or answer (non-stream/offline), finish, failure, stop and fallback; collapses after finish; Show work mounts run view; no fake steps; 61 AI tests pass. • Checks passed: node --test tests/ai-run-*.test.js 61/61; node tools/ai-run-chat-check.mjs (problems [], answer raw identical flag off/on, 0 external, 0 console errors, 0 failed); work-map, detail, view, workflow checks problems []; build-repro 40 routes/119 files identical. |
| AW09 | P1 | UI | AW08 | Add the project workbench | Run list; multiple runs; clear; empty state; 320 px; no data leaves the tab | | | |
| AW10 | P1 | Data | AW08 | Add the generic adapter and one real workflow | One workflow emits read, request, write and finish; no file contents; adapter tests pass | | | |
| AW13 | P1 | Data | AW02 | Instrument file operations | A read and a write in the Files workspace emit `file.read` and `file.write` with path, action, bytes, lines, language, sensitive and revision; no content; flag off emits nothing; tests pass | | | |
| AW11 | P1 | QA | AW09 AW10 AW13 | Accessibility and performance pass | Keyboard, screen reader, reduced motion, 320 px and 200% zoom pass; budgets met; no long task over 50 ms | | | |
| AW12 | P1 | Design | AW11 | Review and decide | Five viewers understand the demo; existing checks pass; decision is keep, change or remove | | | |

## Files walkthrough

Run `node tools/check-files.mjs http://127.0.0.1:8765` against a local build to exercise the primary flow in an isolated browser profile. For a manual pass, open /app/projects.html, import Study with README.md and src/solve.py containing a second line of return sum(nums). Press Ctrl or Cmd + P, search sum, verify the path and line 2, press Enter and check the editor selection. Save a version, pin, open Pinned, delete, restore from Trash, reload and compare contents and history. Repeat at 360 and 1280 px, switch files rapidly and check there is only one Expression explorer. Run `node --test tests/file-finder.test.js tests/workspace-library.test.js`. The current library uses browser storage. Trash consumes quota and is excluded from export. Sequential stale writes are rejected. Simultaneous writes require FS06.

