# The Boot.dev Path: roadmap

**Status:** Roadmap. The data lives in `src/bootdev-roadmap.js`, and the numbers come from the shipped packs at read time.
**Board:** [app/bootdev-roadmap.html](../app/bootdev-roadmap.html) (open the file in a browser; no server is needed). Build and check it with `node tools/bootdev-roadmap.mjs build` and `node tools/bootdev-roadmap.mjs check`.
**Date:** 21 December 2026
**Boot.dev facts checked:** 20 December 2026 against the live Boot.dev site (see section 10).
**Reference:** Boot.dev Backend path (Python + Go), 16 courses and 8 projects, checked on 20 December 2026.
**Related:** [bootdev-path-curriculum.md](bootdev-path-curriculum.md) (the path outline), [codefield-2.0-spec.md](codefield-2.0-spec.md) (the lesson contract)

The curriculum outline in [bootdev-path-curriculum.md](bootdev-path-curriculum.md) is one revision behind the data. Use this document and `src/bootdev-path.js` for the counts.

---

## 1. What this roadmap says

The Boot.dev Path is one ordered route: 9 stages, 24 tracks, 86 chapters, 566 planned lessons, 10 projects, about 258 guided hours. This roadmap says three things:

1. **Where we are.** 60 of 566 planned lessons are shipped: 11 percent. 7 tracks are in progress, 17 are planned, 0 are complete.
2. **What "done" means.** Every stage has one artifact the learner can show, and one unlock check that proves it.
3. **What goes beyond Boot.dev.** Each stage gate, each chapter plan, and the 2.0 lesson contract. Section 7 gives the side-by-side.

How to read it:

- A track is **complete** only when its shipped lesson count equals the chapter plan in `src/bootdev-path.js`. No box is ticked by hand.
- The next chapter of a track is the first chapter whose planned lessons are not all shipped yet. It is counted from the lesson total, in order.
- Progress percent is `round(shipped / planned * 100)`.

`src/bootdev-roadmap-live.js` reads the shipped packs and builds the same numbers. `tools/bootdev-roadmap.mjs` writes the board `app/bootdev-roadmap.html` from the template `tools/bootdev-roadmap.template.html`, and `check` fails when the board is stale. The test `tests/bootdev-roadmap.test.js` checks that the data, the board, and this document agree. `node tools/bootdev-quality-check.mjs` checks the evidence in each quality gate row against the shipped packs.

---

## 2. Status at a glance

| Measure | Value |
| --- | ---: |
| Stages | 9 |
| Tracks | 24 |
| Chapters | 86 |
| Chapters full | 8 |
| Planned lessons | 566 |
| Shipped lessons | 60 |
| Progress | 11% |
| Tracks in progress | 7 |
| Tracks complete | 0 |
| Tracks planned | 17 |
| Projects | 10 |
| Guided hours | 258 |
| Shipped lesson minutes | 1,895 (31.6 h) |
| Shipped problems | 60 |
| Problem test cases | 238 |
| Problem hints | 120 |
| Checkpoints | 60 |

Shipped quality evidence, counted by the live module:

- 83 code sections: 77 run in the page (36 Python, 14 bash, 11 SQL, 16 Go), 6 are read-only (2 git examples, 2 text transcripts, 1 SQL note, 1 Python example that fails on purpose).
- Every shipped lesson has 10 to 12 sections, 1 quiz, 1 retrieval prompt, 5 or 6 callouts, 3 objectives, and a checkpoint.
- All 60 lessons now carry a predict step, an explicit prediction lock, one native trace fixture (23 Python, 7 shell, 7 Git, 7 SQL, 16 Go), three levelled hints with evidence, a misconception and counterexample, a source link with review date, and six-kind practice per concept.
- The path ships 157 non-write practice items: 47 predict, 47 explain, 21 trace, 21 debug, and 21 extend across 21 concepts. Every concept covers all six kinds; write comes from the linked graded problem for each lesson.
- The 7 tracks load in Learn and appear as 7 catalog paths in the learning-paths page.
- Every shipped problem has a starter, a solution, 2 hints, and 2 to 4 tests.
- Each shipped lesson takes 30 to 45 minutes. The 60 lessons take 1,895 minutes in total, an average of 32 minutes each.
- Eight chapters are full: Python chapters 1 and 2, and chapter 1 of the other six shipped tracks.

---

## 3. Stages

| Stage | Stage | Hours | Tracks | Chapters | Planned | Shipped | Problems |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| bd-stage-0 | Stage 0 · Start and study | 4 | 1 | 1 | 10 | 0 | 0 |
| bd-stage-1 | Stage 1 · Python foundations | 46 | 6 | 21 | 137 | 30 | 30 |
| bd-stage-2 | Stage 2 · Read, model, debug | 24 | 3 | 9 | 61 | 15 | 15 |
| bd-stage-3 | Stage 3 · Design and abstraction | 40 | 3 | 12 | 94 | 0 | 0 |
| bd-stage-4 | Stage 4 · Go and services | 40 | 3 | 12 | 80 | 15 | 15 |
| bd-stage-5 | Stage 5 · Servers and the web | 32 | 2 | 8 | 52 | 0 | 0 |
| bd-stage-6 | Stage 6 · Run it for real | 28 | 3 | 12 | 64 | 0 | 0 |
| bd-stage-7 | Stage 7 · Security and scale | 24 | 2 | 8 | 50 | 0 | 0 |
| bd-stage-8 | Stage 8 · Capstone and career | 20 | 1 | 3 | 18 | 0 | 0 |
| **Total** | | **258** | **24** | **86** | **566** | **60** | **60** |

Each stage has an artifact and an unlock check:

| Stage | Artifact | Unlock |
| --- | --- | --- |
| Stage 0 · Start and study | A written study plan and the first prediction + trace explanation. | Plan one week of study and explain the predict-run-explain loop. |
| Stage 1 · Python foundations | BookBot CLI: reads a file, counts words, reports top words, and handles a missing file. | Run BookBot from the command line and pass its checks. |
| Stage 2 · Read, model, debug | Fix-It Pack: repair five failing programs, each with a trace and a test. | All five repairs pass, and you can state the cause of each bug. |
| Stage 3 · Design and abstraction | Asteroids game: game loop, player, asteroids, score, and tests. | The game starts from one command, and its scoring tests pass. |
| Stage 4 · Go and services | Pokedex CLI and Blog Aggregator: one reads a remote API, one stores feeds in a database. | Both tools run end to end against a local database. |
| Stage 5 · Servers and the web | Static Site Generator and the AI Agent project. | A Markdown folder builds to a servable site, and the agent answers with a tool. |
| Stage 6 · Run it for real | A Docker image, a CI pipeline, and a log query or dashboard. | One command builds and starts the service from a clean checkout. |
| Stage 7 · Security and scale | A security review and a queue-backed worker. | The worker retries a failed job without losing it, and the review has no open issue. |
| Stage 8 · Capstone and career | Capstone: a deployable service with database, auth, tests, CI, a container, and a README that runs. | A second person can run it from the README alone. |

---

## 4. Tracks

Every track has a chapter plan. A course has 4 chapters, except AI Coding and Job Search (3). A project track has 1 chapter.

| Track | Title | Kind | Stage | Chapters | Planned | Shipped | Status | Next chapter | Next lesson |
| --- | --- | --- | --- | ---: | ---: | ---: | --- | --- | --- |
| learning-to-learn | Learning to Learn | course | Stage 0 | 1 | 10 | 0 | planned | — | — |
| bd-python | Python: Build It Twice | course | Stage 1 | 4 | 30 | 16 | in progress (53%) | Lists, Dictionaries, Strings, And The Cost Of Each Lookup. | — |
| bookbot-path | BookBot | project | Stage 1 | 1 | 1 | 0 | planned | — | — |
| bd-linux | Linux 1: The Shell | course | Stage 1 | 4 | 28 | 7 | in progress (25%) | Pipes, Redirection, Filters, And Text Tools. | — |
| bd-linux2 | Linux 2: Processes and Signals | course | Stage 1 | 4 | 26 | 0 | planned | — | — |
| bd-git | Git 1: Commits and Branches | course | Stage 1 | 4 | 28 | 7 | in progress (25%) | Blobs, Trees, And Commits, And How They Form One Graph. | — |
| bd-git2 | Git 2: Teams and History | course | Stage 1 | 4 | 24 | 0 | planned | — | — |
| bd-models | Programming Models | course | Stage 2 | 4 | 30 | 8 | in progress (27%) | References, Aliasing, Copying, And Mutation. | — |
| bd-debug | Debugging Lab | course | Stage 2 | 4 | 26 | 7 | in progress (27%) | Reproduce, Isolate, Fix, And Prevent. | — |
| fix-it-debug-path | Fix-It Pack | project | Stage 2 | 1 | 5 | 0 | planned | — | — |
| bd-oop | Object-Oriented Programming | course | Stage 3 | 4 | 30 | 0 | planned | — | — |
| bd-fp | Functional Programming | course | Stage 3 | 4 | 28 | 0 | planned | — | — |
| bd-dsa | Data Structures and Algorithms | course | Stage 3 | 4 | 36 | 0 | planned | — | — |
| bd-go | Go: Build It Properly | course | Stage 4 | 4 | 30 | 8 | in progress (27%) | Structs, Interfaces, And Errors. | — |
| bd-http-clients | HTTP Clients | course | Stage 4 | 4 | 22 | 0 | planned | — | — |
| bd-sql | SQL and Data Modelling | course | Stage 4 | 4 | 28 | 7 | in progress (25%) | SELECT, Filtering, Grouping, And Subqueries. | — |
| bd-http-servers | HTTP Servers | course | Stage 5 | 4 | 30 | 0 | planned | — | — |
| bd-files | File Servers and Caches | course | Stage 5 | 4 | 22 | 0 | planned | — | — |
| bd-docker | Docker | course | Stage 6 | 4 | 24 | 0 | planned | — | — |
| bd-cicd | CI/CD | course | Stage 6 | 4 | 20 | 0 | planned | — | — |
| bd-observability | Logging and Observability | course | Stage 6 | 4 | 20 | 0 | planned | — | — |
| bd-security | Web Security | course | Stage 7 | 4 | 26 | 0 | planned | — | — |
| bd-pubsub | Pub/Sub Architecture | course | Stage 7 | 4 | 24 | 0 | planned | — | — |
| bd-career | AI Coding and Job Search | course | Stage 8 | 3 | 18 | 0 | planned | — | — |

A dash in the next-chapter column means the track has no shipped lesson yet or is complete. A dash in the next-lesson column means no later shipped lesson exists yet for that chapter; the next-chapter column still names the chapter to build next.
Stage 0 is the existing Learning to Learn pack (10 lessons), planned on the board. Section 8 lists the 10 projects.

---

## 5. Slices

A slice is the next batch of work. Each slice names the tracks it finishes and the evidence it must leave.

| Slice | Name | Status | Tracks | Exit check |
| --- | --- | --- | --- | --- |
| RM0 | Foundation | done | all | The path manifest, the chapter plan, and the 7 shipped tracks: 34 lessons, 34 problems, 134 tests. |
| RM1 | Finish the shipped tracks | next | bd-python, bd-linux, bd-git, bd-models, bd-debug, bd-go, bd-sql | Match each count to the chapter plan: 30 + 28 + 28 + 30 + 26 + 30 + 28 = 200 lessons. |
| RM2 | Learn placement | done | all | Show every Boot.dev Path track in the learning-paths page and the Learn hub. 7 of 7 tracks appear in Learn and as 7 catalog paths in the learning-paths page. |
| RM3 | 2.0 lesson contract | next | all | Add predict, a trace fixture, and six practice kinds to each shipped lesson. All 60 shipped lessons now carry steps, predictions, native trace fixtures, native code runners, six-kind per-concept practice, hints, misconceptions and sources; a human screen-reader session and later-stage content remain. |
| RM4 | Stage 1 finish | planned | bd-linux2, bd-git2, bookbot-path | Linux 2 and Git 2 written. BookBot milestones tested. |
| RM5 | Stage 2–3 | planned | fix-it-debug-path, bd-oop, bd-fp, bd-dsa | Fix-It Pack, OOP, functional, DSA, and the Asteroids project shipped. |
| RM6 | Stage 4–5 | planned | bd-http-clients, bd-http-servers, bd-files | HTTP clients, HTTP servers, file servers, Pokedex, Blog Aggregator, Static Site Generator, AI Agent. |
| RM7 | Stage 6–7 | planned | bd-docker, bd-cicd, bd-observability, bd-security, bd-pubsub | Docker, CI/CD, logging, web security, pub/sub, each with a stage artifact. |
| RM8 | Stage 8 and capstone | planned | bd-career | AI coding and job-search lessons, plus the capstone with a README that runs. |

RM8 also finishes the capstone project. Order: RM1 first, because 7 tracks already have lessons. RM2 and RM3 can run in parallel with RM1. RM4 starts when RM3 is done for Stage 1.

---

## 6. Quality gates: the 2.0 lesson contract

Every lesson in the Boot.dev Path follows the Codefield 2.0 lesson contract. The table is the proof: it says which part is shipped, which part is partial, and which part is open. The status column is evidence from the shipped packs, not a plan.

| Gate | Status | Evidence |
| --- | --- | --- |
| Lesson structure | partial | All 60 lessons have 10–12 sections, 1 quiz, 1 retrieval prompt, 5–6 callouts, 3 objectives, and a checkpoint with 2 hints. Every lesson takes 30–45 minutes. |
| Graded problem per lesson | partial | 60 of 60 lessons link one problem. Each has a starter, a solution, 2 hints, and 2–4 test cases (238 in total). |
| Runnable code in every lesson | passed | 77 of 83 code sections run in the page: 36 Python, 14 bash, 11 SQL, and 16 Go. Shell, Git, SQL, and Go have native runners; Git commands run through the Git runner from the bash sections. 6 sections are read-only by design: 2 git example outputs (git log and a commit graph), 2 text transcripts (Git conflict markers and a Python traceback), 1 SQL 'Counting' explanation note, and 1 Python example that fails on purpose. |
| Every code block runs in the validator | passed | tests/bootdev-path.test.js runs all 77 runnable sections: 36 Python sections with Python, 14 shell sections (7 Linux and 7 Git blocks) with the native shell and Git runner, 11 SQL sections with the local SQLite runner, and 16 Go sections with the Go toolchain. Two SQL sections are checked as intentional errors, and the 6 documented read-only sections stay skipped. The Python and Go tests skip only when their runtime is missing. |
| Predict before reveal | passed | All 60 lessons have a predict step, an explicit prediction lock, and a concept link in the learning graph. The prediction lock is shipped in Learn for all 60 lessons. Tests validate each lock and step contract. |
| Trace fixture for each stateful example | passed | All 60 lessons ship a trace fixture (60 total); contract tests check exact output. The fixtures use native languages: 23 Python, 7 shell, 7 Git, 7 SQL, and 16 Go, with no Python models left for shell, Git, SQL, or Go. An integration test runs every fixture through the normalized Learn loop and the native trace runners for each language. A 21 December headless Edge probe recorded pass evidence for 34 of 34 with the native runners, and the 60-lesson automated Edge access check covers all 60 lessons for layout, keyboard, and ARIA semantics. |
| Six practice kinds per concept | passed | Every concept has all six practice kinds: 157 non-write items (47 predict, 47 explain, 21 trace, 21 debug, 21 extend) across 60 lessons and 21 concepts. In every lesson, write comes from the linked graded problem; tests run every debug/extend solution and starter. |
| Graduated hints that name the evidence | passed | All 60 lessons set the v2 hints field with three levels (Clarify, Point, Plan) and an evidence note. Existing checkpoint hints stay in place, and each of the 60 problems still maps its 2 hints to the Point and Plan levels. |
| One named misconception and counterexample | passed | All 60 lessons have a structured misconception and counterexample field, grounded in each lesson's Trap callout. The original 60 Trap callouts remain. |
| Source link and review date per lesson | passed | All 60 lessons have an HTTPS source link and a reviewed date (2026-12-20 for the first 34 lessons, 2026-12-21 for the 26 new lessons). Contract tests check every link is HTTPS and every review date is present. |
| Keyboard, screen reader, phone at 390 px | partial | Automated Edge check (tools/bootdev-access-check.mjs) was run on all 60 lessons at 390 px: no overflow or clipped controls, visible Tab stops, keyboard-operable prediction lock, and ARIA semantics for the prediction and lesson loop. The recorded result (tools/bootdev-access-results.json) covers all 60 lessons. A human screen-reader session is still open. |
| Find the tracks in Learn | passed | The 7 tracks load in the Learn catalog and appear as 7 catalog paths in the learning-paths page, with chapter-based stages and their shipped lessons. tools/bootdev-quality-check.mjs verifies that each generated stage title and lesson list matches the explicit lesson chapter map. |

Status counts: 3 partial, 0 open, 9 passed. A gate is passed only when a test or a recorded session proves it.

---

## 7. Against Boot.dev

The benchmark is the Boot.dev Backend path (Python + Go). Its own page says "16 courses and 8 projects". It lists 24 numbered items: 16 courses and 8 projects. I checked it on 20 December 2026. The 16 courses are: Learn Python for Beginners, Learn Linux, Learn Git, Learn Object Oriented Programming in Python, Learn Functional Programming in Python, Learn Data Structures and Algorithms in Python, Learn Go, Learn HTTP Clients in Go, Learn SQL, Learn HTTP Servers in Go, Learn File Servers and CDNs with S3 and CloudFront, Learn Docker, Learn Web Security in Go, Learn Pub/Sub in RabbitMQ and Go, Learn AI Coding, and Learn How to Find a Programming Job. The 8 projects are: BookBot, Asteroids, AI Agent, Static Site Generator, First Personal Project, Pokedex, Blog Aggregator, and Capstone.

### 7.1 Where the two are the same

The skill order is the same: Python, Linux, Git, OOP, functional Python, data structures, Go, HTTP, SQL, servers, Docker, security, pub/sub, AI coding, capstone, job search. The coding-first loop is the same: read a little, write code, run it, pass the tests. Projects sit between the courses, not only at the end.

### 7.2 Where the Boot.dev Path goes deeper

| Point | Boot.dev | The Boot.dev Path |
| --- | --- | --- |
| Order of skills | Python, Linux, Git, OOP, FP, DSA, Go, HTTP, SQL, servers, Docker, security, pub/sub, AI, capstone, job search. | The same order in 9 stages and 24 tracks. Each track has a chapter plan and each stage has a gate. |
| Lessons | 16 courses, mostly short lessons and coding exercises. | 566 planned lessons in 86 chapters; 60 shipped. Each shipped lesson has 10–12 sections, a quiz, retrieval, and a checkpoint. |
| Practice | Write-and-pass exercises and Training Grounds: over 40,000 student-rated challenges in four types (write code, fix the bug, mock interviews, quizzes). | One graded write problem per lesson plus 157 non-write practice items: predict, trace, debug, explain, and extend for every concept. |
| Projects | 8 projects in the Backend path, often grouped at the end. | 10 projects placed between courses, with one artifact per stage (BookBot, Fix-It Pack, Asteroids, Pokedex, Blog Aggregator, Static Site Generator, AI Agent, Capstone). |
| Depth of each topic | One Linux course; two Git courses (Learn Git and Learn Git 2); SQL as query syntax. | Linux 1 and 2, Git 1 and 2, a separate Programming Models track, and SQL that starts with data modelling. |
| Debugging | No dedicated debugging course. Debugging is a chapter in Learn Docker. Training Grounds has a "Fix the bug" challenge type. | Debugging Lab (26 lessons) and the Fix-It Pack (5 repairs). |
| Proof of work | Pass the tests and finish the path. | Every stage ends with a named artifact and an unlock check. A second person must run the capstone from its README. |

### 7.3 What Boot.dev does that we do not do yet

Checked on 20 December 2026 against the live Boot.dev site:

- **Training Grounds.** The practice page says "over 40,000 student-rated challenges". It has four types: write code, fix the bug, mock interviews, and quizzes. It also uses spaced repetition. We have one write problem per lesson plus 157 non-write practice items across all six kinds for every concept.
- **Boots, the built-in AI tutor.** A chat helper that uses the Socratic method. Boot.dev says it helps you find the answer and does not give the answer. It is part of the paid membership. We have no tutor.
- **Explainer videos.** Boot.dev has short animated explainer videos inside lessons. Its course guide says courses are text-first, and video is not the main medium. Video comes with the content. We have no videos.
- **A certificate of completion.** Boot.dev gives a certificate of completion to members. It is not an accredited credential.

Not a gap: Boot.dev does not offer a job guarantee or an employer network. Its FAQ says how long it takes to be "job ready" is "completely up to you". Its guarantee is a 30-day refund on the membership. It has a job-search course, not a job promise. An earlier version of this document said Boot.dev had a job guarantee. That was wrong, and it is removed.

Say these gaps out loud. Do not claim parity on them.

### 7.4 Size and shape against the benchmark

| Item | Boot.dev | The Boot.dev Path |
| --- | ---: | ---: |
| Courses | 16 | 15 course tracks and 9 project tracks |
| Projects | 8 | 10 |
| Planned lessons | Not stated in one number | 566 |
| Shipped lessons | All courses complete | 60 (11%) |
| Guided hours | Not stated | 258 (planning estimate, not a promise) |
| Stage gates | None | 9 artifacts, 9 unlock checks |
| Lesson contract | Short reading plus an exercise | 12 named quality gates, 9 passed, 3 partial and 0 open |

---

## 8. Projects

| Project | Track | Stage | Goal |
| --- | --- | --- | --- |
| BookBot | bookbot-path | 1 | Read a text file, count words, report the top words, and handle a missing file. |
| Fix-It Pack | fix-it-debug-path | 2 | Repair five failing Python programs: a loop, a branch, an alias, a return, and a guard. |
| Deeper Python Tool | bd-python | 1 | Write the same text-report tool twice: once with functions and once with classes. |
| Asteroids | bd-oop | 3 | Build a small game with a loop, a player, and moving targets. |
| Pokedex | bd-http-clients | 4 | Build a command-line tool that fetches data, caches it, and reports it. |
| Blog Aggregator | bd-sql | 4 | Build a Go service with a database that reads feeds and lists posts. |
| Static Site Generator | bd-http-servers | 5 | Turn text nodes into a static site: nodes, inline, blocks, then files. |
| AI Agent | bd-http-servers | 5 | An optional project: models, tools, function calling, and a loop that uses them. |
| Personal Project | bd-dsa | 3 | Build something of your own with the tools from Stages 1–3. |
| Capstone Service | bd-career | 8 | A deployable service with database, auth, tests, CI, a container, and a README that runs. |

BookBot has 3 milestones, and the Fix-It Pack has 5 repairs. Both are tracked by milestone in `src/bootdev-path.js`.

---

## 9. What is not proved yet

- **No track is complete.** The best track is Python at 16 of 30 lessons.
- **No stage gate is passed.** Every stage artifact is still planned, except the pieces already shipped.
- **No quality gate is open; 3 are partial and 9 passed.** Access is partial: the automated Edge check covers 390 px, keyboard, and ARIA semantics on all 60 lessons, but no human screen-reader session is recorded. Structure and problem stay partial until the remaining stage contract is proven. The runnable-code, code-gate, and trace gates are passed.
- **6 of 83 code sections are read-only by design.** They are 2 Git example outputs (git log and a commit graph), 2 text transcripts (Git conflict markers and a Python traceback), 1 SQL 'Counting' explanation note, and 1 Python example that fails on purpose. All 77 executable sections run with native runners.
- **All 77 runnable sections run in the test.** tests/bootdev-path.test.js runs 36 Python sections, 14 shell sections, 11 SQL sections (two checked as intentional errors), and 16 Go sections, then checks the 6 documented read-only sections stay skipped. The Python and Go tests skip only when their runtime is missing.
- **All 60 trace fixtures pass through the Learn loop with native runners.** The fixtures use 23 Python, 7 shell, 7 Git, 7 SQL, and 16 Go; no shell, Git, SQL, or Go lesson uses a Python trace model. An integration test runs every fixture through the normalized Learn loop and the native trace runners for each language. A 21 December headless Edge probe clicked Record trace in all 34 lessons that had shipped then and recorded pass evidence for 34 of 34 with the native runners (16 Python, 5 shell, 3 Git, 5 SQL, 5 Go), with 0 console errors. The 60-lesson automated Edge access check covers all 60 lessons at 390 px for layout, keyboard, and ARIA semantics; it does not run trace recording.
- **Learning Path stages match their lessons.** Each shipped lesson names its chapter in `bootdevLessonChapters`, and the generated path index uses those chapters. For example, `bd-git` shows one commit stage and one branches-and-merges stage.
- **The HTML board was rebuilt from the live roadmap.** The board has 12 gate rows and no page overflow in the earlier headless probes. No human visual review is recorded.
- **Hours are an estimate.** 258 guided hours is a planning number, not a measurement.
- **`docs/bootdev-path-curriculum.md` is older than the data.** Its shape table still says 8 stages and 348 planned lessons. The data in `src/bootdev-path.js` is the source of truth.

---

## 10. Sources

Checked on 20 December 2026:

1. Boot.dev Backend path: https://boot.dev/paths/backend?tech=python-golang. The page says "16 courses and 8 projects" and lists 24 numbered items.
2. Boot.dev course catalog: https://boot.dev/courses. No debugging course is listed. Learn Git 2 is listed here, not in the Backend path.
3. Boot.dev about page: https://boot.dev/about. It describes Boots (the AI tutor), the Socratic method, and video-based resources.
4. Boot.dev Training Grounds: https://boot.dev/training. It says "over 40,000 student-rated challenges" and lists write code, fix the bug, mock interviews, and quizzes.
5. Boot.dev FAQ: https://boot.dev/faq. Job readiness is "completely up to you"; there is a 30-day refund and no job guarantee.
6. Boot.dev return policy: https://boot.dev/return-policy. Refunds are within 30 days, one per customer.
7. Boot.dev course guide: https://boot.dev/create-a-course. Courses are "text-first" and video "is not the primary medium".
8. Boot.dev Docker course: https://boot.dev/courses/learn-docker. Chapter 7 is "Debug".
4. `src/bootdev-path.js`: the path manifest, chapter plan, and projects.
5. `src/bootdev-roadmap.js` and `src/bootdev-roadmap-live.js`: this roadmap and its live numbers.
6. `docs/codefield-2.0-spec.md` §4.5: the lesson contract.
