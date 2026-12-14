# Codefield product spec and delivery plan

**Status:** Working specification
**Product:** Codefield, one local-first code learning workspace
**Date:** 30 November 2026

## Product promise

A learner writes or speaks code in one familiar editor, sees the values their program produces, discovers what those values can do, and practices a problem without losing their place. The same editor, saved work, output, completion, and method explorer follow the learner between Playground, lessons, LeetCode practice, and supported mobile screens.

The interface gives the editor the largest stable area. Code, current values, printed output, examples, and method previews each keep a predictable place. Updating output must not resize or cover the editor or another information panel.

## Who it serves

- Beginners who need a guided route from basic values to solving their first coding problems.
- Practicing developers who want fast problem search, language-aware tools, examples, trace, and saved approaches.
- Phone users who need to edit, navigate, inspect and solve with touch or voice.
- Learners who use speech and need clear feedback about microphone capture, recognition, and spoken responses.

## Product principles

1. **One editor model.** Playground, problem practice, lessons, and notebook use the same editor component, language selection, completion, method exploration, saved files, output, and accessibility behavior. A pop-out can be minimal while retaining the same editing state.
2. **Values are visible.** Show statically inferred values as estimates and executed values as observed. Keep printed output distinct from the variable/value inspector. Never present an estimate as verified execution.
3. **Every panel owns its space.** Main editor, current value, full output, example results, trace, and method preview use bounded panels with their own scroll. Long data is scrollable inside its panel. A newly appearing result cannot move another panel.
4. **Language behavior is honest.** Show which features are available for the selected language and which are estimated, executed, or unavailable. Do not silently return empty completion or label incomplete catalogs complete.
5. **Offline remains useful.** Editing, local drafts, built-in lessons/problems, static value inference, local autocomplete, and saved files work without a server or hosted model. Remote compiler and AI features identify their connection need.
6. **Touch and voice are first-class.** Primary controls are reachable and readable on narrow screens. Voice actions are deterministic, reviewable, reversible where practical, and do not require an AI model for editor commands.
7. **Fast, small, and understandable.** Preserve the lightweight static app and avoid large runtime dependencies unless a measured user need justifies one.

## Information layout

### Desktop

- Persistent compact navigation and language selector.
- Editor in the center, occupying the largest working area.
- A stable current-value and method-preview area adjacent to the editor.
- Full output and variable history in separate, visible panels. Panels have independent scroll and clear labels.
- Problem description and catalog search have their own region. Example input, expected output, actual output, and pass status remain visually distinct.
- Trace controls navigate recorded steps and show the values for the selected step. A trace is only called a debugger if it can pause and inspect execution.

### Phone

- Editor remains the primary screen and preserves the current draft during navigation.
- A compact tool strip reaches Methods, Values, Output, Trace, Files, Undo, and Voice without shrinking the editor permanently.
- Selecting a tool opens its own sheet or panel and returns to the same cursor and scroll position.
- Use the visual viewport and on-screen keyboard state to size the editor. Respect safe areas and avoid horizontal overflow.
- Completion and method choices support tap to preview and a clearly separate acceptance action. Scrolling the completion list must not accidentally insert code.

## Core behavior

### Shared editor

- One mountable editor interface accepts language, draft, completion provider, value observers, method preview, and optional compact presentation.
- It provides selection-aware insertion, keyboard navigation, undo/redo, find, indentation, copy, download, accessible labels, and persistent cursor behavior.
- The workspace editor is the normal editor in Playground, LeetCode, lessons, notebook, and visual/code blocks.
- Saved files and snippets use one browser-local library with language, filename, timestamp, rename, duplicate, import/export, and deletion recovery behavior.
- Optional auto-indentation is a user preference, available per editor and remembered across sessions. Enter keeps the current indentation, increases it after an opening block, and decreases it before a closing block when that language's rules are unambiguous. Manual indentation remains available when auto-indentation is off.
- Lightweight, opt-in formatting rules are language-specific and preserve the user's code when a rule is uncertain. Examples include Ruby `key.include? word` → `key.include?(word)`, Go `for i := range len word` → `for i := range len(word)`, Python `len word` → `len(word)`, and Rust `value.to string` → `value.to_string()` when the typed pattern and expression boundary are unambiguous. The editor may offer the normalized form before applying it. Formatting never silently rewrites a larger expression.
- Add editor shortcuts for selecting the next occurrence (`Ctrl+D`), inserting a line below (`Shift+Enter`), matching-parenthesis navigation/highlight, and related delimiter matching for `()`, `[]`, and `{}`. Shortcuts must respect OS/browser conventions, work with selections, and be discoverable in the editor's shortcut help.
- Enter between matching delimiters creates an indented line and a correctly aligned closing delimiter where the selected language uses brace blocks. Backspace beside an editor-inserted empty pair removes both delimiters. These assists are optional and must not interfere with IME composition or mobile keyboard input.

### Completion and method exploration

- Completion opens from the first meaningful prefix and is available in problem and lesson editors as well as Playground.
- It supports member syntax such as `word.chars.ta`, collection methods, static functions such as Python `len(word)`, and language/module functions such as Go `strings.ToUpper(word)`.
- It supports member chains, methods with and without parentheses, prefix/built-in functions, module or namespace calls, associated/static methods, collection operations, and methods supplied by traits/interfaces or imported extensions where the source context provides evidence. Rust completion includes methods from applicable standard-library traits, shows the trait or receiver context when relevant, and handles borrowed values such as `&str`, `String`, `Vec<T>`, slices, iterators, `HashMap`, `HashSet`, `Option`, and `Result`.
- Completion uses the inferred receiver type, problem parameter types, imports/use statements, visible declarations, and active language. When type inference is incomplete, show safe language-level candidates and mark their scope. Do not return an empty list merely because the runtime is unavailable or the type is partially inferred.
- Matching is case-sensitive or case-insensitive according to the language and symbol category. A one-character prefix returns relevant candidates quickly. Typed text replaces only the active token; accepting a completion preserves surrounding code, inserts required delimiters only when appropriate, and places the caret inside required arguments.
- The method explorer is available on demand even before a method prefix is typed. Selecting a known variable opens its value/type and compatible operations. Selecting a method shows its signature, effect, relevant docs, example and bounded before/after preview when possible.
- Each priority-language fixture includes declarations, problem parameters, member access, a one-letter prefix, method chains, free-function syntax, imported/module functions, nested delimiters, and a case where no unsafe suggestion should be made. Rust fixtures include trait-provided methods and iterator chains. Fixes must run against the shared editor, LeetCode extension, and mobile completion UI.
- Each suggestion has a concise signature or description. When a bounded preview can be computed safely, show before and after values. A missing preview must not hide the suggestion.
- Method catalogs come from versioned language data or official documentation where licensing and availability allow. Catalog coverage is explicit by type and runtime version. Dynamic user-defined methods are shown only when the tool can infer them safely.

### Values, output, and execution

- The Values panel shows current bindings and types. Before execution, clearly mark literal/type inference as an estimate. After execution, show observed values and source step where available.
- Full Output preserves all user prints, errors, and returned value. It does not inject automatic prints into the user's visible output.
- Optional tracing writes separate structured observations to the Values and Trace panels. Instrumentation must preserve semantics, execute expressions once, cap output, and decline unsupported syntax without corrupting code.
- Auto-run is debounced, cancellable, and avoids sending stale drafts. Slow/remote runtimes show a fast estimate in a distinct provisional color only when a recognized estimator exists. Compiler confirmation changes it to a verified state.
- Basic execution works locally for JavaScript, Python, and Ruby when their bundled workers load. External compilation is clearly identified for languages using a hosted compiler.

### LeetCode problem workflow

- Problem discovery supports search by title, number, slug, difficulty, topic, data structure, algorithm, progress, and roadmap.
- Each problem page keeps statement, examples, constraints, editor, output, variable values, trace, method explorer, hints, and completion status distinct and readable.
- Published examples run automatically after a pause when supported. The user does not need a manual run to see example status.
- A pass means all available published examples passed. It never implies hidden tests or official submission acceptance.
- On a pass, show an unmistakable completion state, award local progress once per problem/language/approach, save the attempt, and offer the next problem or a harder constraint.
- Keep drafts, attempts, languages, and distinct approaches separately. A user may solve one problem in multiple languages or with multiple approaches.
- Opening a problem in Playground transfers statement, examples, language and starter code. Returning to the problem restores its draft and location.

### Learning

- One concept-first curriculum lets the learner switch languages on a lesson while retaining drafts per language.
- Each topic contains explanation, worked example with the shared editor, short prediction/checkpoint, visualization where it clarifies the concept, guided problem practice, reflection, and a next step.
- A route proceeds from basic values and control flow to collections, functions, complexity, data structures, algorithms, testing, and project work.
- The interface shows progress steps and verified checkpoints. Content is reviewed for correctness, language-specific examples, coherent sequence, and substantive learning activity.
- Language-specific courses supplement the universal track for Go, Rust, Python, C, Ruby and other supported languages without fragmenting the shared concepts.

### Voice and audio

- The voice area presents separate, explicit states: microphone permission, listening, transcript, command interpretation, applied edit, spoken playback, and error.
- A mic test displays input level and a visible transcript preview. A successful transcript must be visible even when audio playback is disabled.
- A Speak response control has a test button and visible volume/status feedback. If playback is blocked or no voice is available, show the reason and keep text output usable.
- Speech recognition and text-to-speech are separate capabilities. The app must not imply that the microphone is broken because no spoken response was heard.
- Commands include navigation, selection, insertion, deletion with confirmation, common declarations, assignments, comparisons, loops, functions, printing, method lookup, value reading, run, save/open, and problem navigation.
- Commands work from a local deterministic grammar for supported forms. The user previews the planned edit before applying it. Undo restores the last edit. AI is optional for tutoring and open-ended speech, never required for basic voice editing.
- Document browser, OS, language, and connectivity requirements. No audio is transmitted to an AI provider without an explicit AI action.

### Mobile coding and CodeSwipe

- Provide a touch-first keyboard row for punctuation, indentation, undo, navigation, and method/completion access.
- CodeSwipe is a selectable command/template and symbol surface. Until continuous gesture typing is implemented and validated, describe it as swipeable command templates rather than a full swipe keyboard.
- Use native keyboard input as the baseline. Voice and CodeSwipe add input paths without blocking ordinary typing.

## Language coverage contract

A language is “supported” only for the feature rows that have a passing fixture and visible status. Each release publishes a coverage matrix by language for:

- syntax highlighting and indentation
- completion for local variables, problem parameters, fields and module functions
- value/type inference
- method descriptions and official reference links
- previews by supported value and method
- local estimates
- actual execution
- execution trace and observed local values
- problem starter generation and example checking
- learning examples and voice templates

Priority language set: **JavaScript, Python, Ruby, Go, Rust, C, C++, Java, and C#**. Other existing languages remain supported at their verified feature level. This is a practical order for validation, not a claim that every language has identical syntax or runtime features.

“Full method coverage” means the catalog matches the documented standard/core library for a named language/runtime version and exposes unsupported receiver categories clearly. It does not mean predicting arbitrary third-party package methods or executing unsafe dynamic code.

## Quality and acceptance gates

A release candidate is ready for user testing when:

1. The automated suite passes, with any environment-dependent failures recorded.
2. Editor smoke tests pass in Playground, LeetCode practice, a lesson checkpoint, and the notebook.
3. For every priority language, prefix-completion fixtures pass for member calls, free/prefix functions where applicable, chains, problem parameters, imports/modules, trait/interface methods where applicable, and partially inferred receivers. A Rust fixture specifically verifies trait methods such as iterator operations and collection methods appear after one typed character.
4. Runtime tests confirm actual output, values, and pass/fail status for each runtime advertised as runnable.
5. C and Rust examples compile against their language adapters. Negative compile cases return readable errors.
6. Phone and desktop checks cover navigation, editor focus, completion selection, value panel, output scroll position, file save/open, voice controls, and no overlap/horizontal overflow.
7. Keyboard/editor checks cover Ctrl+D next-occurrence selection, Shift+Enter line insertion, matching delimiter navigation/highlight, optional auto-indent on/off, Enter between delimiters, smart Backspace, format rules, and preservation of selection/caret. Repeat touch and IME tests where applicable.
8. No UI test reports a hidden/pushed panel when output grows, a stale result shown as current, or an unmarked estimate presented as actual.
9. Extension artifacts are rebuilt after shared editor changes and their version matches the tested source.
10. Documentation and the release notes state tested coverage, known limits, setup and rollback.
11. Publishing occurs only after the user approves the concrete release candidate and target.

## Delivery plan

### Pass 0 — Baseline and release inventory

- Preserve the current working tree and list existing modified/untracked work.
- Run the app and extension test suites. Capture the current failure list and browser smoke baseline.
- Create the language-by-feature coverage table from actual code and fixtures.
- Identify the currently published build, extension source/build relationship, and release steps.
- Exit: reproducible baseline and prioritized defects, without overwriting user work.

### Pass 1 — Unified editor and stable layout

- Audit editor mounts in Playground, practice, lessons, notebook, and extension.
- Fix duplicate editor implementations where the shared editor can be used without changing behavior.
- Normalize panel sizes, independent scrolling, responsive breakpoints, focus return, and no-overlap behavior.
- Validate common use at desktop, tablet and narrow phone widths.
- Exit: same editing and exploration controls at all in-app editor entry points.

### Pass 2 — Values, methods, completion, and execution truth

- Build prioritized language fixtures for member calls, prefix calls, chains, unknown types, collection literals, and problem parameters.
- Improve safe inference and method lists where measured gaps are found.
- Test preview correctness against literal and runtime examples. Label estimates, observations, and unknown values accurately.
- Make output scroll follow new output while preserving user scroll when they inspect earlier lines.
- Verify auto-run debounce/cancellation and compiled-language estimate-to-verification flow.
- Exit: each advertised feature has a passing fixture and no stale result is shown as current.

### Pass 3 — LeetCode practice workflow

- Stabilize problem search and filters at wide and narrow widths.
- Keep statement, editor, output, values, trace, and method explorer accessible without overlap.
- Verify imported starter code and return-to-problem state.
- Verify published-example checks, near-solved feedback, solved celebrations, multi-language progress, and separate approaches.
- Exit: a user can find, solve/check, save, and continue to a next problem without losing work.

### Pass 4 — Curriculum and problem learning

- Audit every lesson and pathway for usable explanation, valid example, checkpoint, result, and next action.
- Make the universal concept path language-switchable with separate drafts per language.
- Tie problem practice to concepts and skill progress. Remove duplicate or low-quality entries only after mapping saved progress.
- Exit: beginner route progresses from first code to a first verified problem, with transparent steps.

### Pass 5 — Voice and phone input

- Implement the voice states and mic test above. Test microphone permission denial, no device, no transcript, playback blocked, and successful recognition/playback independently.
- Audit command coverage in all priority languages, including symbols, comparisons, declarations, blocks, methods, selection, undo, and problem navigation.
- Test touch completion without accidental insertion and preserve editor caret across drawers/sheets.
- Exit: a user can write and revise a small solution by voice or touch and inspect results on phone, with text fallback and undo.

### Pass 6 — Release candidate and publication

- Run all automated, language, extension, desktop and phone checks.
- Update coverage table, docs, screenshots, release notes and version.
- Produce a tagged candidate and packaged extension. Preserve a rollback artifact.
- Present the exact tested candidate, remaining known limitations, and the release target for approval.
- Publish only after that approval.

## Next-pass issue list

1. Diagnose voice input versus spoken response independently. Add the mic-level/transcript test and a separate speaker test.
2. Add C as a language throughout the feature coverage matrix and complete the missing Codefield entry points before advertising it as priority.
3. Audit one-letter completion and method explorer behavior in every shared-editor mount, especially practice and extension.
4. Verify C/Rust live values and trace with instrumented fixtures containing headers, loops, mutation, errors, and no print statements.
5. Fix narrow viewport panel overlap and make output/value navigation reachable with the mobile keyboard visible.
6. Review existing course examples and checkpoints for native-language correctness before expanding the catalog.
7. Make the output autoscroll policy consistent and test follow mode versus manual scroll.
8. Rebuild and smoke test the LeetCode extension after shared changes.
9. Audit Rust completion against standard-library receiver and trait contexts. Add regression cases for iterator chains, `String`/ `&str`, `Vec<T>`/slices, `HashMap`/ `HashSet`, `Option`, `Result`, and associated functions. Ensure the method explorer remains reachable if the type or import analysis is incomplete.
10. Add duplicate-line/selection, matching-delimiter highlight/navigation, optional auto-indent, safe Enter/Backspace assists, and per-language formatting rules to the shared editor specification and verification matrix.

## Related plan: live visual hot-reload (14 December 2026)

The owner supplied a sub-spec for live visual hot-reload, shareable snapshots,
structured paid tracks and embeddable snippets. The woven version, with the gap
to today's build and the owning cards, is [live-visual-plan.md](live-visual-plan.md).
This document stays the product promise; the new page is the delivery delta.

## Decision record

- Local, no-login storage is the initial persistence model. Export/import is the portable backup.
- Hosted compilers are opt-in, labeled, and only used for languages without a bundled local runtime.
- AI is an optional tutor. Core editor, method catalog, voice templates, and basic learning should work without an AI key.
- A language coverage matrix is the source of truth for feature parity. “Every method works everywhere” is not a valid acceptance statement without runtime and type boundaries.
- Autocomplete coverage is validated by language-versioned fixtures and receiver categories. A suggestion catalog is never described as exhaustive unless its version, source, and tested scope are recorded.
- The November 2026 browser speech APIs vary by browser and device. Microphone capture, recognition, and audio playback are tested and reported as separate capabilities.
