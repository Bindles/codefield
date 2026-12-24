# The Boot.dev Path: a deeper curriculum

**Status:** Curriculum outline and track design. This document defines the content; the lessons and problems follow in the same folders.
**Date:** 19 December 2026
**Reference:** Boot.dev Backend path (Python + Go), checked in December 2026: 16 courses and 8 projects. [1]
**Related:** [codefield-2.0-spec.md](codefield-2.0-spec.md) (the Backend & Systems path), [learning-pack-format.md](learning-pack-format.md), [learn-hub.md](learn-hub.md)

---

## 1. The idea in one paragraph

The Boot.dev path is a clear, ordered route from first code to a backend job: Python, Linux, Git, OOP, functional Python, data structures, Go, HTTP, SQL, servers, Docker, security, pub/sub, AI coding, a capstone, and job search. Its strength is the sequence and the amount of coding. **The Boot.dev Path** keeps that sequence and adds depth at every step: every course has a fixed chapter plan, every lesson has a deep dive, and every chapter has a project with a tested "done" check.

**Promise:** the same path a backend developer walks, with the reasons behind every rule written down and the evidence that the code works.

**What stays the same as Boot.dev:**

- The order of skills. Python first, then Go, then backend services.
- The coding-first loop: read a little, write code, run it, pass the tests.
- Projects between the courses, not only at the end.
- Spaced review of the ideas that matter.

**What goes deeper:**

| Boot.dev habit | The Boot.dev Path addition |
| --- | --- |
| Short reading plus a coding exercise | Each lesson has 5–8 short sections, one runnable example, one quiz, one retrieval prompt, and one checkpoint |
| Courses are mostly self-contained | Each stage ends with a capstone that joins the stage's courses into one working system |
| "It works" is the finish line | Every project has milestone tests and a written "done when" rule |
| Visual widgets in some lessons | Every lesson names how to see the idea execute: trace, data table, or timeline |
| Bugs appear at random | Every course has two bug-hunt lessons: one for the common mistake, one for a subtle one |
| Interview prep at the end | Design and debugging questions appear in every stage |
| One correct solution | Each lesson states one common wrong belief and a counterexample |

**Non-goals:** the DevOps path, the Data Analyst path, video lessons, leaderboards, and job guarantees. The Backend path covers what a backend developer needs. DevOps and data skills appear where the backend path needs them (Docker, CI, logs, SQL, a data project).

---

## 2. Shape and size

| Item | Count | Note |
| --- | ---: | --- |
| Stages | 8 | They match the 2.0 Backend & Systems stages |
| Tracks | 24 | 24 planned tracks: 13 new course tracks listed in Learn now, 2 existing project packs, and 9 planned course tracks (marked planned in the path data) |
| Projects | 11 | 7 guided projects, 2 portfolio projects, 1 capstone, 1 job-search packet |
| Planned lessons | 348 | 28 to 30 per track; a first slice of lessons ships now |
| Guided hours | about 420 | Design estimate before independent practice, not a promise |

Each track has a short id (`bd-` prefix), a first lesson, a chapter plan, and a test file. A track whose lessons are not written yet still has its chapter plan and one lesson that opens in Learn.

---

## 3. The path

### Stage 0 · Start and study (about 4 hours)

- **Track:** Learning to Learn (existing, 10 lessons).
- **Goal:** learn how to study: attention, memory, spacing, retrieval, and self-explanation.
- **Gate:** plan one week of study and explain the predict-run-explain loop.

### Stage 1 · Python foundations (about 46 hours)

1. **Python: Build It Twice** (`bd-python`) — 30 lessons. Values and types, control flow, functions, collections, strings, files, errors, modules, and a first project that builds the same tool in two styles.
2. **BookBot** — Stage 1 project (existing v2 pack, three milestones).
3. **Linux 1: The Shell** (`bd-linux`) — 28 lessons. The shell, files, processes, permissions, pipes, and packages.
4. **Linux 2: Processes and Signals** (`bd-linux2`) — 26 lessons. Processes, signals, the proc filesystem, networking basics, scripting, and the shell as a tool.
5. **Git 1: Commits and Branches** (`bd-git`) — 28 lessons. Commits, branches, merges, and the object model behind them.
6. **Git 2: Teams and History** (`bd-git2`) — 24 lessons. Rebase, remotes, worktrees, bisect, and how to work on a team.

### Stage 2 · Read, model, debug (about 24 hours)

7. **Programming Models** (`bd-models`) — 30 lessons. How the machine holds values, how trade-offs are measured, and how memory layout, references, and copying change behaviour: the science under every language.
8. **Debugging Lab** (`bd-debug`) — 26 lessons. Reproduce, isolate, fix, prevent; stack traces, traces, and tests.
9. **Fix-It Pack** — five Python repairs (existing v2 pack).

### Stage 3 · Design and abstraction (about 40 hours)

10. **Object-Oriented Programming** (`bd-oop`) — 30 lessons. Classes, encapsulation, composition, polymorphism, and when not to use inheritance.
11. **Functional Programming** (`bd-fp`) — 28 lessons. Pure functions, closures, recursion, decorators, and lazy pipelines.
12. **Data Structures and Algorithms** (`bd-dsa`) — 36 lessons. Big-O, sorting, stacks, queues, linked lists, trees, tries, hash maps, graphs, and the limits of each.
13. **Asteroids** — guided project (game loop, player, asteroids).

### Stage 4 · Go and services (about 40 hours)

14. **Go: Build It Properly** (`bd-go`) — 30 lessons. Types, interfaces, errors, slices, maps, pointers, generics, and concurrency.
15. **HTTP Clients** (`bd-http-clients`) — 22 lessons. DNS, URIs, headers, methods, JSON, caching, and errors.
16. **SQL and Data Modelling** (`bd-sql`) — 28 lessons. Relational modelling first, then queries, joins, transactions, indexes, and query plans.
17. **Registries and CLIs (Pokedex)** — guided project (a command-line tool with a cache and a data source).
18. **Blog Aggregator** — guided project (a Go service with a database and feeds).

### Stage 5 · Servers and the web (about 32 hours)

19. **HTTP Servers** (`bd-http-servers`) — 30 lessons. Servers, routing, JSON, storage, sessions, authentication, authorization, and docs.
20. **File Servers and Caches** (`bd-files`) — 22 lessons. Static files, fetching remote files, object storage, streaming, and cache rules.
21. **Static Site Generator** — guided project (a small compiler from text to files).
22. **AI Agent (optional project)** — guided project in the 2.0 spec: models, tools, function calling, and a loop that uses them.

### Stage 6 · Run it for real (about 28 hours)

23. **Docker** (`bd-docker`) — 24 lessons. Images, layers, volumes, networks, Compose, and debugging containers.
24. **CI/CD** (`bd-cicd`) — 20 lessons. Test gates, build artifacts, reproducible builds, and release checks.
25. **Logging and Observability** (`bd-observability`) — 20 lessons. Log levels, structured logs, metrics, health checks, and one debug trace.

### Stage 7 · Security and scale (about 24 hours)

26. **Web Security** (`bd-security`) — 26 lessons. Authentication, authorization, injection, XSS, secrets, secure transport, and incident response.
27. **Pub/Sub Architecture** (`bd-pubsub`) — 24 lessons. Queues, topics, delivery rules, routing, retries, and durable consumers.

### Stage 8 · Capstone and career (about 20 hours)

28. **AI Coding and Job Search** (`bd-career`) — 18 lessons. How to use AI without losing the skill, how to present projects, and how to apply.
29. **Capstone** — portfolio project: a deployable service with database, auth, tests, CI, a container, and a README that runs.

---

## 4. Cross-cutting rules

1. **Every lesson has a deep dive.** A lesson is not "read and click next". The closing sections name: the rule, the traps and wrong beliefs, how to see the idea execute (trace, data table, or timeline), and how to prove it works.
2. **Every lesson has a bug.** The lab or the bug-hunt lesson shows a small program with a deliberate mistake. The learner predicts the output before running it.
3. **Every track has a capstone.** The last lesson of each track builds a small tool from the track's ideas. The project tracks go further and give milestone tests.
4. **Big-O is a habit, not a lesson.** Where a choice of data structure or query changes cost, the lesson says the cost and how to measure it.
5. **One source of truth.** The path is stored as data in `src/bootdev-path.js`. Learn, the flow and the job roll-up read the same data. `docs/language-parity.md` and the generated indexes derive from it.
6. **No false claims.** The runner, the container steps, and the database steps need the local server or a setup check. When a step needs a tool the browser cannot run, the lesson says so and gives a browser-sized version.

---

## 5. Where the path goes beyond Boot.dev

| Boot.dev | The Boot.dev Path |
| --- | --- |
| Read a lesson, then write code | Read, predict, see it execute, explain, write, then debug |
| A project after a course | A project at every stage, with milestone tests |
| Data structures once, in Python | Data structures once, then again in Go with the memory picture |
| SQL as query syntax | SQL starts with data modelling: keys, normal forms, "one fact in one place" |
| Security as one course | Security rules appear where they apply, then return in one course |
| Interview questions at the end | One design or debugging question in every stage |
| No measure of what you learned | Each project ends with a written proof: the test that passes and the reason it works |

---

## 6. Lesson format

Every new lesson follows this order:

1. **Goal** — one sentence: "You will be able to …".
2. **Sections** — 5 to 8 short sections. Each section has one idea, one runnable example, and one caption that states the expected output.
3. **Deep dive** — three callouts: a rule, a trap or misconception, and "how to see it".
4. **Quiz** — at least one quiz that checks the idea, not a fact.
5. **Retrieval** — a prompt with a short model answer.
6. **Checkpoint** — a small task with a tested output, three hints, and a solution.
7. **Problem** — one graded practice problem for the lesson.

The content rules match the 2.0 lesson contract: every code block runs, every hint names the evidence, and every lesson links to one problem and one concept.

---

## 7. Build order

| Slice | Content | State |
| --- | --- | --- |
| 1 | Path data and tests | Done |
| 2 | First lesson in every track | Done |
| 3 | Deep lessons: Python, Linux, Git, Go, SQL | In progress |
| 4 | HTTP, Docker, security, pub-sub, AI coding | Planned |
| 5 | Projects with milestone tests | Planned |
| 6 | Career, capstone, portfolio | Planned |

The path is visible in Learn now. Each track grows lesson by lesson. A track is marked complete in the path data only when its lesson count matches its chapter plan.

---

## 8. Sources

1. Boot.dev Backend path (Python + Go): https://boot.dev/paths/backend?tech=python-golang
2. Boot.dev teaching model and Boots AI tutor: https://boot.dev/about
3. Boot.dev Training Grounds: https://boot.dev/training
4. Boot.dev DevOps path: https://boot.dev/paths/devops?tech=python-golang
5. Boot.dev Data Analyst path: https://boot.dev/paths/data-analyst?tech=python
