# Codefield workspace verification

This checklist separates the flows exercised in the browser from work that still needs release evidence. The [automated scorecard](release-readiness.md) covers the core demo. Its score does not measure all the features below.

## Try the build

Use Node with npm, run `npm ci`, then `npm run build` and `npm start`. Open [Playground](http://127.0.0.1:8765/app/). The build copies the Ruby and Python runtime assets from pinned packages into the local app. Keep the generated vendor folder in the served build. Use **More → Languages & runtimes** to see the execution route and documentation for each language.

## Test plan

| ID | What to exercise | Evidence and limits |
| --- | --- | --- |
| UI-01 | Compare the prior dark workspace with the new cards, progress bars and rainbow accents | Baseline archive and before/after gallery saved outside the source tree. New captures appear in UI History. |
| UI-02 | Navigate between workspaces, hide the rail, reopen it from the header and reload | The wide view remembers the setting. Narrow screens use a temporary drawer. Playground rail audit passed 19 checks. |
| UI-03 | Collapse the statement and editor panels with motion on and off | The temporary tab leaves no permanent column. A reduced-motion preference disables the effect. |
| UI-04 | Inspect phone portrait, landscape, tablet and desktop | 1,280 layout checks passed at 17 sizes from 320×568 to 1512×950. An additional 954 Learn and Practice checks passed after loading changes. These are simulated viewports. |
| LC-01 | Start Two Sum, read the task, switch to Code and run examples | Check the pass count, inspect the first mismatch, edit and run again. A stale score must disappear after an edit. |
| LC-02 | Run a partial answer, a syntax error and a passing answer | Example progress tests distinguish errors, incomplete reports, self-checks and passes. Passing public examples cannot establish a LeetCode hidden-test result. |
| LC-03 | Try the challenge catalog on a narrow screen | Confirm Browse closes after selection, Study and Code are reachable and Insights does not cover the editor. |
| RUN-01 | Rebuild and run Ruby, Python and JavaScript with the CDN unavailable | Local worker smoke tests returned 42. A local web server served the assets. A fully disconnected first visit is outside this test. |
| RUN-02 | Open the runtime picker from Practice, Scene Lab, Project Map and UP | All four displayed 11 language entries and opened the Python draft. Local compiler availability depends on the server. Remote runs send source to the provider shown. Elixir requires export. |
| EXP-01 | Select a method, inspect a result and expand Explore | The method and phone audits check list, preview, title, scroll and control placement. |
| EXP-02 | Run the Ruby starter, scrub the recording and change the source | Verified recorded steps and value changes at 1600 and 320 pixels. An edited source no longer showed the old recording. Recorded replay in Explore is for Ruby and JavaScript. |
| DOC-01 | Search a topic in Explore, inspect an example and follow the language reference | Local guides cover the 11 editor languages. Full official pages depend on their host or the documentation proxy. |
| BOOK-01 | Import a two-chapter Python Markdown file with guided import and no key | Two listings and two self-checks survived save and reload. Verify the chapter and listing language before saving. |
| BOOK-02 | Try Markdown with multiple languages, HTML, text, PDF and EPUB | Structured imports preserve headings and fenced code directly. Text and HTML bypass PDF conversion. Scanned images require OCR before import. |
| BOOK-03 | Choose Gemini, a configured provider or local study guidance | The local guide needs no key. Provider failure falls back to local material. Generated questions are self-checks. Review the excerpts policy before using an external provider. |
| UP-01 | Open Positive total, compare languages, reverse Rust to Ruby | All 15 projections parsed and returned 7 in the shared interpreter on this example. Local rustc separately confirmed the Rust projection. |
| UP-02 | Select Find an overflow and open Compare languages | All 15 projections reproduced the same checked overflow with a line location. Arbitrary source programs and all native diagnostic types are outside this coverage. |
| SCENE-01 | Send a supported script and inputs to Scene Lab, edit a property and replay | The handoff kept the program and input. Test drag assignment, scale changes, save and restore in a project before release. |

## 24 December 2026 verification pass

Built-app browser checks on the local server (`CODEFIELD_PORT=8766 node server.js`):

| Check | Result |
| --- | --- |
| `tools/editor-unification-check.mjs` | 68 checks, 0 failed at 390×844 and 1440×900: lesson-loop practice cards, Playground, Practice, Documentation Lab, Ruby Trail and Voice mount the shared editor; input locks while tests run and unlocks after. |
| `tools/view02-dual-view-check.mjs` | 373 checks, 0 failed: 9 widths × 3 surfaces plus compact phone 390×420 and landscape keyboard 844×260. |
| `tools/first-session-audit.mjs` | 9/9 steps at 390 and 1440 px, 0 console errors, 16 blocked provider requests expected, frictionCount 0. Practice is a visible header link at 390 px (1 click from Learn) and "Resume Two Sum" appears in 35 ms at 390 px and 31 ms at 1440 px. `check-workspace-layout` exits 0; focused `layout-audit` passes 356/377 with 21 remaining failures on other surfaces tracked as UI12 (none from the phone header at 390 or 360 px). |
| `tools/flow09-independent-practice-check.mjs` | 82 checks + 14 destination link checks, 0 failed; reload midway restores lesson completion and the Practice draft from the shared `codefield.learner.v1` ledger. |
| `tools/learn-first-loop-check.mjs`, `tools/flow04-shell-check.mjs --strict`, `tools/flow06-shell-check.mjs`, `tools/flow08-guided-retry-check.mjs`, `tools/view03-trace-details-check.mjs` | Pass in the 24 December battery (run before the final CSS-only VIEW02 short-landscape rule; that rule does not touch these flows). |
| `tools/core-workflow.js --core-only` | 177/177 checks pass after waiting for the async backup export. |
| `tools/result-tabs-check.mjs` | Pass at 1440, 1024, 780, 390 and 320 px; tabs wrap to an equal 2×3 or 3×2 grid in the narrow rail. |
| `tools/practice-rail-check.mjs` | 28/28 checks pass; the collapsed strip may include the inline workspace dock. |
| `tools/playground-rail-check.mjs` | 19/19 checks pass; the collapsed rail is the 44 px attached handle. |
| `tools/collapse-tabs-check.mjs` | Pass after typing into the hydrated shared editor. |
| `leetcode-extension` | `node --test *.test.mjs` 6/6; dist rebuilt with `node build.mjs`. |
| `npm run test:unit` | Final run: 2,176 tests, 2,172 pass, 0 fail, 4 skipped. The Go trace-diff test in `tests/local-execution-stream.test.js` flaked once under parallel load earlier and passes in isolation. The stale VIEW02 static assertion (`tests/view02-dual-view.test.js`) now expects the `phone-polish` layer, the ID-scoped hide selectors and the short-landscape visualizer hide; `view02-dual-view` + `lesson-loop` pass 31/31. |

The editor capability matrix, documented authoring exceptions and the separate Iron UP lab exception are in [editor-parity.md](editor-parity.md). The first-session friction found by the audit is closed: FLOW11 (Practice visible in the phone header beside Playground, Learn and More) and FLOW12 (static early Resume host) are Done in `docs/WORKSPACE-KANBAN.md`; the UP lab editor gap remains tracked as EDIT03, and the remaining focused layout-audit failures as UI12.

## Open release work

- [ ] Run a fresh release check on a frozen checkout, including all generated bundles. Check the skipped tests and confirm production asset limits.
- [ ] Exercise physical Android and iOS devices with a soft keyboard, touch drag, screen reader, slow network, installation, offline reload and long sessions.
- [ ] Test hosted compiler failures, credential expiry, network recovery, and isolation for untrusted source. Verify Elixir execution before advertising full in-app support.
- [ ] Verify live Gemini guidance with permission to transmit representative material. Review large PDFs, tables, diagrams and chapter quality with a human reader.
- [ ] Expand translation coverage beyond the portable UP subset and compare more native toolchains. Confirm documentation access and link integrity with external hosts unavailable.
- [ ] Review the combined working tree and hosted deployment before publishing a version or announcing general availability.

Run `npm test`, `node tools/layout-audit.js http://127.0.0.1:8765` and `npm run release:check` to refresh the local evidence.

