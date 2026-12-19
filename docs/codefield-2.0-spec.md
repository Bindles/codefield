# Codefield 2.0 learning specification

**Status:** Product specification. The Phase 0 foundation and early Phase 1 slices shipped on 18 December 2026; [codefield-2.0-implementation.md](codefield-2.0-implementation.md) records the shipped scope, checks and honest gaps. This document stays the product source of truth.  
**Date:** 18 December 2026  
**Scope:** Curriculum, learning model, visual execution layer, product surfaces, content format, AI coach boundary, delivery phases, and measurement.  
**Companion documents:** [product spec](product-spec-and-plan.md), [Learn hub](learn-hub.md), [Practice loop](practice-loop.md), [trace 2.0 coverage](trace2-language-coverage.md), [capability matrix](capability-matrix.md), [learning pack format](learning-pack-format.md), [market scan](market-research-next-version.md).

---

## 0. Executive summary

Codefield 2.0 combines three things the market keeps separate:

1. **Boot.dev's career-shaped curriculum:** a sequenced path from first program to backend and systems skills, with frequent coding, projects, spaced review, and a Socratic tutor.
2. **The visualization end of the market (Python Tutor and its successors):** real execution shown as code, call stack, variables, heap objects, references, and output at every step, plus VisuAlgo-style algorithm exploration.
3. **Codefield's existing workspace:** one local-first editor and multi-language runtime, semantic method explorer, live values, trace atlas, execution scene, value-change explanations, Recall Deck, Study Board, Learning Lab, Motion mode, voice and phone support, and Open Learning Packs.

The 2.0 product is **one guided school inside one visual coding workspace**. A learner reads a short idea, makes a prediction, runs and steps through the real execution, fixes or builds code, explains it back, and proves transfer with a project. The same concept appears in the reading, the trace, the exercise, the project, and the later review.

**2.0 promise:** *Learn backend and systems skills on a path with a finish line, and see every idea execute instead of imagining it.*

**What 2.0 is not:** a video library, a LeetCode clone, a generic chat tutor, a leaderboard-first game, a no-code builder, or a promise of a job. It is a curriculum plus a visual workbench plus evidence of skill.

### The best-of-three basket

| Source | Best thing to take | How Codefield 2.0 uses it | What we leave out |
| --- | --- | --- | --- |
| **Boot.dev** | Ordered job-shaped curriculum, coding-first lessons, projects, Training Grounds practice types, spaced repetition, Socratic coach | A Backend & Systems path from foundations to capstone, with projects at every stage and mixed practice | Paywall-first interactivity, grind-heavy leagues, narrow frontend coverage, reading-only explanation as the main format |
| **Python Tutor / visual learning tools** | Truthful execution views: line cursor, stack, heap, references, step controls, output | Every stateful lesson and exercise can open a trace-backed scene; algorithm lessons get editable storyboards | Tiny 1,000-step sandbox as the product limit, no curriculum, no progress, no projects |
| **Visual-modern platforms** | Scrimba-style edit-in-the-explanation, Brilliant-style visual tutor, VisuAlgo exploration and training, Scrimba Explain-style narrated visual lessons | "Pause and edit" walkthroughs, a coach that points at and drives the visualization, algorithm exploration, and generated narration from verified lesson assets | Video-only lessons, AI that dumps answers, dark-pattern streaks, leaderboards by default |
| **Curriculum/practice competitors** | Exercism's real-code feedback and mentoring, CS50 Duck's Socratic questioning, Hyperskill's knowledge map and IDE projects, CodeSignal/freeCodeCamp proof of skill | Rubric feedback on the learner's code, hint trees, a mastery map, project milestones, and proof-of-work checks | Mandatory human mentor queues, paid certificates, classroom LMS features in the first release |
| **Codefield today** | Local-first multi-language editor, semantic model, method explorer, execution scene, trace atlas, value changes, Recall Deck, Study Board, Learning Lab, Motion mode, voice, offline, SDK | Reuse these modules instead of building a second product or a second progress store | Duplicate progress keys, contract-only layers, features that are not wired to a learner surface |

---

## 1. Research findings

The research below comes from public product pages and published studies checked in December 2026. Product claims are labelled as claims. Prices change; check them before quoting them to a learner.

### 1.1 Boot.dev: the curriculum end

Boot.dev is a self-paced school for backend development, DevOps, and data analysis. Its main strength is not production value or visual polish. It is the **sequence and the coding volume**.

- The Backend path teaches Python, then Go or TypeScript, followed by Linux, Git, data structures and algorithms, HTTP, SQL, servers/APIs, Docker, and web security. The Go version lists 16 courses and 8 projects, with an estimated 12 months for many beginners. The DevOps path lists 16 courses and 4 projects; the Data Analyst path lists 12 courses and 5 projects. [1][2][3]
- The default lesson loop is short explanation -> write code -> run -> pass assignment. Lessons sit in chapters, courses, and ordered paths; projects combine concepts into larger builds. [4][5]
- **Training Grounds** adds coding-from-scratch challenges, debugging exercises, quizzes, and conversational mock interviews. Boot.dev says it personalizes practice from learning history and spaced repetition. [6]
- Motivation uses XP, levels, streaks, quests, leaderboards, leagues, and guilds with shared boss events. Community help lives mainly in Discord. [7][8]
- **Boots**, the AI tutor, is designed to question rather than hand over answers, and using it carries an in-game penalty. [4]
- Limited modern AI is no longer a fair blanket criticism: the catalog now includes a "Build an AI Agent in Python" project and an AI coding course covering agents, tools, context, MCP, and feedback loops. [9][10]
- A 2026 update added interactive graph, SQL join, and memory widgets in selected lessons. These are useful additions, but they are not the main teaching format. [8]
- Pricing is a subscription: US list price was $399/year ($33/month equivalent) or $59/month. Learners can read much of the content for free, but assignments, quizzes, and interactive features mostly need membership. There is a 30-day refund policy with limits. [11][12]
- Boot.dev is not a frontend or mobile curriculum. Its own comparison says to look elsewhere for HTML, CSS, and React. Independent learner discussion often calls video supplemental and the path challenging. [4][13][14]

**What works:** clear sequence, high coding frequency, projects that grow harder, backend/DevOps depth, spaced retrieval, and a tutor that protects effort.

**What is still weak:** visual explanation is an add-on inside a few lessons; the browser editor rarely shows the machine's actual state; learners can finish a lesson without being able to predict or debug the code; much of the motivation is game pressure; and the platform focuses on backend careering rather than learning how to learn.

**The upgrade opportunity for Codefield:** keep the backbone and replace the weakest part of the loop: *reading about code* becomes *predicting, seeing, stepping, explaining, and building with the code*.

### 1.2 Python Tutor and the visualization end

Python Tutor is the benchmark for execution understanding. It runs real code and lets the learner step forward and backward through line-level execution while showing the code location, call stack, local variables, heap objects, references, and output. It is especially strong for scope, recursion, aliasing, and pointer behavior. UC San Diego reports 25–30 million users, 500 million+ visualizations, and a 2026 Test of Time award. [15][16][48]

- It supports Python, Java, C, C++, and JavaScript, with modern language updates including async JavaScript. [17]
- It is deliberately a microscope for short examples. Python, Java, and JavaScript traces cap at about 1,000 steps; C and C++ cap at about 300. Source size is limited, file and network access are absent, and Python has a restricted module set. Imported library data structures may not visualize like built-in types. [17][18]
- Students report that it helps with data-structure labs and understanding execution flow, changing variables, calls, references, and errors. [19]
- A common failure mode is **too much detail**: some students find the full variable log and technical method calls overwhelming, and prefer a higher-level algorithm view for sorting. [20]
- The wider lesson from visualization research is to make learners **predict, then step and check**. A study found better engagement and perceived learning when learners predicted outcomes before watching a visualization. [21] Another study found weaker post-test performance for one Python Tutor condition than for other feedback approaches, so the tool is not automatically better than good teaching. [22]

The rest of the visualization end offers the missing pieces:

| Tool | Best idea | Limit or caveat |
| --- | --- | --- |
| **VisuAlgo** | Guided algorithm e-Lecture, free exploration with editable/test inputs, and automatically checked training questions [23] | Free academic project with a desktop-first design and mobile-lite mode; an algorithm atlas rather than a debugger for arbitrary learner code |
| **Algorithm Visualizer** | Open-source code-driven visualizations through tracer libraries [24] | A 2026 review reported the last commit in June 2024, so the project is effectively dormant |
| **Programiz Code Visualizer** | Browser step-through for Python/Java with variables, calls, objects, and output; launched June 2025 | Integrated into a commercial learning product; early feedback asks for more complex examples [25][26] |
| **CS Visualizer** | Flowcharts, recursion trees, data-structure animation, OOP diagrams, complexity analysis; IDE integration | Desktop/IDE tool rather than a web curriculum; independent learner evidence is limited [27] |
| **Brilliant's Koji** | A visual tutor that sees the interactive on screen, sketches, highlights diagrams, and edits the simulation | Teaches Brilliant's concepts, not the learner's own arbitrary code [28] |
| **Scrimba Explain / scrims** | Editable screencasts; Explain turns a question into a short narrated visual lesson made from slides, code, diffs, and diagrams | Strong for explanation; not a real memory/execution debugger [29][30] |

**What works:** real execution truth, stack/heap/reference views, time travel, editable inputs, step prediction, and visual narration.

**What is still weak:** most visualizers are standalone toys with no path, no projects, no review, no measurable mastery, and no bridge to background concepts such as HTTP, SQL, or Git.

### 1.3 The competitive middle: code learning plus modern features

This table records observed features; vendor positioning is marked as a claim. "Useful to adapt" is an editorial judgment for Codefield, not an independent audit.

| Platform | Useful feature to adapt | Main gap for this spec | Take? |
| --- | --- | --- | --- |
| **Scrimba** | Scrims merge video and an editable editor; Explain generates short narrated visual lessons; free tier and regional pricing; $49/month, $294/year list [29][30] | No step-by-step runtime memory visualization; no backend career spine | Take edit-in-the-explanation and visual narration |
| **Codecademy** | Career/certification paths and AI Builder: describe an app and get a learning path explaining how it was built [36] | Execution visualization is absent; subscription tiers are complex | Take the "explain the artifact" idea, not the pricing model |
| **freeCodeCamp** | Free, donor-funded, ~300-hour certifications with verified exams; very large curriculum [37] | Video/article-heavy and no visual execution debugger | Take the free verification principle |
| **Exercism** | Free human mentoring and automated analysis on real solutions across ~85+ tracks and 8,000+ exercises; Insiders adds optional AI/dark mode [38] | Mentor supply is hard to scale; no visual runtime trace | Take real-code feedback and solution comparison |
| **Hyperskill** | Knowledge Map plus project-first work inside JetBrains IDEs; standalone plugin shipped December 2025; paid subscription [39][49] | Depends on an external IDE and paid plans | Take the mastery/knowledge map and project-in-real-tool idea |
| **CS50** | CS50 Duck is a Socratic AI tutor trained not to hand over answers; used by about 201k students/teachers and ~35k prompts/day [40] | Not a visual debugger or a broad product curriculum | Take Socratic questioning and guardrails |
| **Brilliant** | Visual interactive learning with Koji, a tutor that can point at and edit the on-screen simulation [28][41] | Teaches concepts with its own interactives; not learner-code tracing | Take visual, on-screen tutoring |
| **Codédex** | Gamified world/avatar with Lumi AI companion; low-cost subscription [43] | More theme and motivation than deep backend/systems work | Take light identity and momentum, not grind |
| **CodeSignal** | Vendor markets Learn Assessments as "prove skills" and offers a mobile AI tutor [42] | Focus on hiring/assessment; limited free depth | Take demonstrated-skill checks |
| **LeetCode** | Large problem bank, contests, company lists, and an AI debugger/agent on some tiers [45] | Interview grind; solution-first culture; not a teaching curriculum | Take problem volume and retry queues, reject default solution exposure |
| **DataCamp** | Certifications combine a timed exam and take-home case study; acquired Optima in 2025 to generate learning content in real time [44] | Data-focused; not a code execution visualizer | Take exam plus artifact assessment |
| **Mimo** | Mobile micro-learning at large scale [46] | No execution visualization or deep curriculum | Take phone-first flow, reject shallow lessons |
| **Replit** | Agent-native building; free Replit Learn "vibe coding" courses from December 2025 [47] | Building tool first; learning is secondary | Take "build real artifacts", reject agent skipping the learning |
| **Educative** | Text-first interview prep plus AI code feedback and mock interviews [49] | Text-heavy; no execution visualization | Take concise text lessons and embedded code checks |

**Market gap:** curriculum platforms teach code but almost none show the learner's own program execute as memory and values inside the lesson. Visualization tools show execution but have no curriculum, projects, or proof of mastery. Modern AI tutors mostly answer in prose; the rare visual tutors work on the platform's own examples, not the learner's code. **No mainstream product puts sequenced curriculum + real execution visualization + multi-modal learning + projects + grounded Socratic AI in one local-first workspace.** That is Codefield 2.0's position.

### 1.4 What Codefield already has

Codefield does not start from zero. Current repository evidence:

- **One local-first workspace** with Playground, Learn, Practice, Files, Books, Voice, and offline/PWA support.
- **Real multi-language execution:** 11 languages are in the capability matrix; 10 have Run ready (Ruby, Python, JavaScript, Rust, C, C++, Go, C#, Java, Crystal) and Elixir is unavailable. Of the 88 capability cells, 11 are ready, 59 are limited, and 18 are unavailable. There are more than 250 Learn lessons across 16 tracks, 236 tutorials, and 254 bundled problems in the content checks.
- **Semantic and visual tools:** method explorer and previews, live values, Execution Scene, Run Atlas, Trace Walkthrough, X-Ray flow, value-change explanations, Algorithm Studio, trace/step contracts, and canvas plus accessible text summaries.
- **Learning system parts:** Recall Deck with spaced review, Study Board, Learning Lab (10 lessons on attention, memory, and practice), Motion mode, next-best-action helpers, and the shared learner ledger.
- **Coach:** optional local/server AI, a free keyless fallback, an offline coach, task allowlists, bounded workspace context, and code-sharing controls. AI work-view models and adapters also exist.
- **Content platform:** Open Learning Packs, a content SDK, content validation checks, and a route/capability catalog.

**Gaps to close in 2.0:**

| Gap now | Why it matters | 2.0 answer |
| --- | --- | --- |
| Learn tracks are language/pattern collections, not one job-shaped path | Learners still ask "what next?" and cannot see a finish line | Backend & Systems path with stages, projects, and gates |
| Trace is `limited`; picker is closed; only JavaScript, Python, and Ruby have goldens | Visualization is strongest where it is wired, not everywhere | Tiered trace readiness; close the picker gate only with tests + UI evidence |
| Most lessons are read + quiz + one checkpoint | Reading can feel like progress without skill | Every lesson has prediction, trace, debug/explain, build, and recall evidence |
| Visualization is a separate tool or panel | Learners must know when to open it | Traces and scenes appear inside the lesson, practice, and project loop |
| No backend, SQL, Git, HTTP, Linux, Docker, or deployment curriculum | Boot.dev's strongest ground is missing | Stages 4–7 of the flagship path |
| Projects are experiments, not milestones with acceptance tests | Completion does not become proof | Project Studio with milestones, tests, rubric, artifact page |
| Progress is split across legacy keys and surfaces | Study decisions cannot use full evidence | One learning graph and one learner ledger |
| AI can explain, but is not tied to a learning policy | Risk of answer vending and false confidence | Grounded Coach 2.0 with hint ladder and trace evidence |

---

## 2. Product thesis

### 2.1 The 2.0 promise in one sentence

**Codefield 2.0 is a local-first school for backend and systems builders: every concept is read, predicted, seen executing, practiced, explained, built, and reviewed.**

### 2.2 Principles

1. **A path with a finish line beats a library of tabs.** The flagship path has stages, projects, and gates. Every lesson exists to move a learner through that path.
2. **Execution is the source of truth.** Observed values, traces, and test results outrank guesses, static estimates, or AI prose. Static estimates are labelled as estimates.
3. **Predict before reveal.** Learners commit to an output or next state before they run or step. The delta teaches more than the answer.
4. **One idea, many representations.** Learners can switch between reading, stepping, diagrams, narration, code, and teach-back at any time. We do not label a learner as one "style." Research does not support matching instruction to a fixed learning-style label; it does support clear explanations, dual coding, examples, prediction, self-explanation, spacing, and retrieval. [31][32][33]
5. **Prove with artifacts, not minutes.** A completed lesson is a small signal. A project with tests, a trace explanation, and a delayed transfer check is stronger proof.
6. **The coach questions, it does not vendor answers.** Hints point at evidence and get more specific only when needed. Full solutions unlock only after a real attempt and create a retry.
7. **Local-first, private, accessible, and phone-ready by default.** Core learning works offline; public AI sharing is explicit; keyboard, touch, voice, screen readers, captions, and reduced motion are part of each surface.
8. **Calm motivation.** Show momentum and mastery, not loss aversion. Streaks are optional and forgiving. Leaderboards are opt-in at most and never the default.

### 2.3 Where 2.0 goes beyond Boot.dev

Boot.dev is the curriculum reference, not the ceiling. Codefield 2.0 improves it in twelve concrete ways:

1. **Visual execution in every stateful concept.** Stack, heap, references, call frames, output, and change explanation replace prose-only mental models.
2. **Prediction lock before run.** The learner commits to what will happen, then checks.
3. **Six practice types per concept:** predict, trace/step, write, fix/debug, explain, and extend. Boot.dev relies mainly on write-and-pass plus Training Grounds.
4. **One learning ledger.** Quizzes, checkpoints, failed tests, predictions, projects, and reviews feed one memory and mastery model instead of separate bars.
5. **Projects earlier and more vertical.** Every stage ends with an artifact; scaffolding fades from guided to independent; the capstone is deployable or runnable.
6. **A grounded visual coach.** The coach reads the learner's code, tests, and trace, and can drive the scene ("show me this line", "explain this alias"). It asks before it tells.
7. **Real multi-language transfer.** One concept ID with language variants and side-by-side comparison. Codefield already runs 11 languages; 2.0 uses that for transfer, not for a wider but shallower catalog.
8. **Content quality gates.** Every code sample runs; every trace fixture matches the canonical engine; every exercise has tested tests, graduated hints, and a known misconception; every lesson has a source and review date.
9. **Offline, private, accessible, mobile.** Boot.dev is cloud-first and desktop-oriented. Codefield keeps the core loop local and usable on a phone.
10. **Evidence-based learning skills.** The existing Learning to Learn course and Study Board become part of the path, not an optional side lab.
11. **Proof of work, not a participation badge.** A learner leaves with tested projects, trace explanations, and retry history. No job guarantee is claimed.
12. **Calm mechanics.** XP can exist as a quiet progress signal; pressure, leagues, and fake urgency stay out of the core.

---

## 3. The 2.0 learning loop

### 3.1 The seven-step loop

Every concept lesson, exercise, and project milestone uses the same loop. The learner does not have to learn seven separate interfaces.

| Step | Learner action | Product surface | Visualization role | Evidence recorded |
| --- | --- | --- | --- | --- |
| 1. **Orient** | Read one short goal and connect it to the last idea | Lesson head, "You will be able to..." | One anchor diagram or before/after picture | Concept view, start time |
| 2. **Predict** | Commit to an output, value, next line, or bug cause | Prediction lock beside Run/Step | Prediction hidden until reveal; difference highlighted | Prediction and confidence |
| 3. **See / Step** | Run, scrub, step forward/back, inspect stack/heap/references/output | Editor + Execution Scene / Trace panel | Line cursor, values, heap graph, timeline, value-change text | Trace steps inspected, answers after reveal |
| 4. **Explain** | Say why a value changed or return to a plain-language explanation | Value-change card, Explain It Back prompt, optional voice | Highlighted change and alias links; narration with captions | Explanation text/audio, rubric match, self-rating |
| 5. **Practice** | Write, fix, or extend code; pass tests and unseen cases | Practice workbench with tests and retry | Trace sidecar for the learner's own code; divergence from expected | Attempts, hints used, test failures, first-pass success |
| 6. **Build** | Complete a project milestone or stage artifact | Project Studio | Architecture/request/data-flow diagrams linked to files and tests | Milestone tests, rubric, artifact link |
| 7. **Recall / Transfer** | Review due cards and solve a new, delayed task | Today, Recall Deck, Worth-a-Retry queue | Trace or prediction check for the delayed task | Review grade, transfer result, next review date |

**Rule:** no stateful concept ships without steps 2, 3, and 5. A reading-only page is not a Codefield 2.0 lesson.

### 3.2 Evidence levels for a concept

A concept is not "done" because a page was scrolled. Each concept has a small set of evidence levels, stored in the shared learner ledger.

| Level | Evidence | Example |
| --- | --- | --- |
| **Recognize** | Correct quiz or concept match | Choose what `hash[key]` returns when the key is missing |
| **Predict** | Correct output or next-state prediction before running | Predict `[1, 2, 3]` after two loop passes |
| **Trace** | Read and step a real trace; answer "what changed and why?" | Explain an alias change and point to the shared object |
| **Debug** | Find and fix the cause with a test or trace | Repair an off-by-one loop with hidden failing case |
| **Build** | Make a working function/program that passes tests | Write a function using a hash map and pass unseen cases |
| **Explain** | Teach the idea back in plain words; optional voice | Explain why the two-pointer invariant works |
| **Transfer** | Use the idea later in a new context or another language | Solve a new two-pointer problem after 7 days |

Each concept display shows the highest level reached and the next useful step. A learner can still open any lesson; mastery is a map, not a lock.

### 3.3 Learning modes: multi-modal, not learning-style boxes

Codefield uses "learning modes" as **tools the learner can switch at will**, not as a personality test. Research does not support the common "visual learner / auditory learner" matching claim. [32] It does support concrete techniques: retrieval practice, spacing, interleaving, self-explanation, worked examples that fade, and managing cognitive load. [31][33][34][35]

| Mode | What the learner does | Best for | Core Codefield surface |
| --- | --- | --- | --- |
| **Read** | Read a short idea with one example | First contact and reference | Lesson panel |
| **Predict** | Lock an answer before running | Activating prior knowledge and exposing misconceptions | Prediction lock |
| **See / Step** | Watch the real stack, heap, values, and output change | Building a correct mental model | Execution Scene / Trace |
| **Scrub / Explore** | Change inputs and watch an algorithm or query behave | Algorithm patterns and data intuition | Storyboard lab (VisuAlgo-style) |
| **Compare** | Diff two runs, solutions, languages, or before/after states | Invariants, complexity, transfer | Compare view |
| **Explain** | Say or type why something happened; teach it back | Consolidation and metacognition | Explain It Back / voice |
| **Build** | Write, fix, or extend real code | Skill and agency | Editor + tests |
| **Recall** | Retrieve a card or redo a task after time | Long-term memory | Recall Deck / Worth-a-Retry |

**Progressive disclosure rule:** the scene shows a short "Now" card first, then variables and line, then the full heap/reference graph on request. This protects learners from Python Tutor's documented overload failure mode. [20]

**Mode memory:** remember the last layout and font/voice preferences. Do not trap a learner in a mode or call one mode "the visual learner mode."

---

## 4. Curriculum 2.0: Backend & Systems

### 4.1 Position and paths

The flagship path is **Backend & Systems**: a sequenced program that starts from first code and ends with a tested, runnable backend or systems project. It merges Boot.dev's backend/systems backbone with Codefield's existing tracks.

| Path | For whom | Spine | Reuse from current Codefield |
| --- | --- | --- | --- |
| **Backend & Systems (flagship)** | Learners who want job-shaped backend/systems skill | Python foundations -> Go backend (TypeScript deferred) -> SQL/HTTP/Git/Linux -> production capstone | Learn hub, Playground, Practice, Files, Recall Deck, Study Board, Execution Scene, Trace Atlas, Method Explorer |
| **Rust Systems** | Learners who want memory-level systems understanding | Rust quick start -> Rust Mastery/Deep -> CLI/concurrency project | Rust quick start, Rust Mastery, Rust: The Deep Path, Rustlings Rebuilt |
| **Ruby & Rails Web** | Learners who want a web-application route | Ruby path -> Ruby Mastery -> Rails path -> web project | Ruby path, Ruby Mastery, Rails path, Ruby Trail |
| **Patterns & Interview** | Learners preparing for interviews or solving harder problems | Pattern Lab -> Data structures & algorithms -> mock interviews | Pattern Lab, Interview sprint, Practice problem bank, Algorithm Studio |
| **Learning to Learn** | Every learner; required near the start | Attention, memory, practice, spacing, self-explanation | Learning Lab and Study Board; remains a standalone refresher |

**Language spines for Backend & Systems:**

- **Committed default:** Python for Stages 0–4, then **Go** for Stages 5–7. Go is the committed default because Run is `ready` in the current capability registry and Go Deep content already exists. Boot.dev's Go option maps cleanly onto this spine.
- **TypeScript/JavaScript alternate (deferred):** useful for web-backend learners, but the repository has no TypeScript capability row and TypeScript trace is `planned`. Do not offer it as a full backend spine until a transpile-to-JavaScript runtime plan, source-map trace, capability-registry row, and Stage 5 content exist. JavaScript learners can follow shared concept variants before then.
- **Rust systems alternate:** Rust from Stage 3 onward for learners who choose the systems path.
- **Ruby & Rails alternate:** Ruby for Stages 0–3, Rails in Stages 4–7.
- **Transfer rule:** concepts have one shared ID; language tracks add syntax, runtime behavior, and idiom differences. After Stages 0–2, a learner can take an accelerated "same concepts, new language" lane. Compare view shows the same program in two languages and their traces.

The existing 250+ lessons are not thrown away. They are remapped to stage concepts, upgraded to the 2.0 lesson contract (prediction, trace, practice, recall), and kept as alternative explanations, deep dives, and language variants.

**Boot.dev scope choice:** the flagship is Backend & Systems. Boot.dev's DevOps Engineer and Data Analyst paths are not separate 2.0 paths; production basics (Linux, Git, Docker, CI, observability) enter Stage 7, and SQL/data modeling enters Stage 4. Kubernetes/AWS certification depth and analytics tooling such as Power BI are deferred to later electives until the backend spine is proven.

### 4.2 Stage map

Approximate guided time: **about 220–240 hours** before independent practice. Treat hours as design estimates, not a promise of completion time or job readiness.

| Stage | Hours | Outcome | Main proof artifact |
| --- | ---: | --- | --- |
| 0. Start and study | 2 | Run code, use the loop, make a study plan | First prediction + first trace explanation |
| 1. Programming foundations | 28 | Write small programs with values, control flow, functions, collections, files, and errors | BookBot-style text-report CLI |
| 2. Read, trace, debug | 16 | Read unfamiliar code, use a trace, diagnose an error, write basic tests | Fix-It Pack: repair five failing programs |
| 3. Data and patterns | 34 | Choose and implement core data structures and patterns with complexity reasoning | Search/index tool with traced algorithms |
| 4. SQL and data modeling | 18 | Query, model, and reason about relational data | Personal tracker with SQLite and reports |
| 5. Git, Linux, and HTTP backend | 36 | Use the shell, Git, HTTP/APIs, auth, validation, and tests | Notes API with auth, database, tests, and API docs |
| 6. Systems language and concurrency | 32 | Use memory rules, modules, concurrency, and performance in Go, Rust, or TS | Log analyzer or key-value store |
| 7. Production and capstone | 40 | Package, test, observe, document, and run a real service or tool | Capstone: deployable service or Rust systems tool |
| 8. Interview and career | 18 | Solve aloud, review code, present proof, plan next role | Two mock interviews + portfolio + open-source/code-review artifact |

### 4.3 Stage detail

Each stage follows the same shape: **goal -> concepts -> visual lens -> practice mix -> build -> gate**. Gates are short and practical; they do not block browsing.

#### Stage 0 · Start and study (2 hours)

- **Goal:** open the workspace, run a first program, complete one predict-run-explain cycle, and set a realistic weekly plan.
- **Concepts:** how Codefield works; Run vs Step vs preview; how to ask for a hint; spacing and retrieval basics; implementation intentions ("when and where I study").
- **Visual lens:** one line, one variable, one output; first trace with "Now" card.
- **Practice mix:** predict one line; run it; fix one typo; explain one change.
- **Build:** "Hello, plan": a tiny program that prints a personal study plan.
- **Gate:** the learner can run, step, and explain one line without help.
- **Reuse:** Learn Welcome lesson, Motion mode First steps, Study Board, Learning Lab lesson 01.

#### Stage 1 · Programming foundations (28 hours)

- **Goal:** write small, correct programs from a blank editor and read basic errors.
- **Concepts:** values and types; expressions; variables and mutation; branches; loops; functions, parameters, returns, scope; arrays/lists; strings; hash maps/records/sets; reading input and files; errors and exceptions; basic debugging prints; intro to tests.
- **Visual lens:** variables table; loop iteration scrubber; call stack for function calls; shared-reference and mutation view; string/collection diagrams; error unwinding.
- **Practice mix:** every concept has predict, write, and fix items, plus one explain prompt. Start with worked examples; fade the scaffolding.
- **Build:** **BookBot** (modernized Boot.dev-style project): read a text file, count words/characters, report most common words, handle a missing file, and pass provided tests. Three milestones: parse -> count -> report/error handling.
- **Gate:** write a small program from scratch; fix one bug with line numbers; explain a loop and a function call using a trace.
- **Reuse:** current core lessons (values, functions, arrays/loops, objects/maps, strings), Ruby/Python/JS/Rust foundations, existing problem bank.

#### Stage 2 · Read, trace, debug (16 hours)

- **Goal:** understand code you did not write; form a hypothesis; verify it with a trace or test.
- **Concepts:** reading unfamiliar code; stack traces; error messages; tracing state; aliasing; recursion basics; boundary cases; test cases and assertions; intro to complexity; debugging method (reproduce -> isolate -> fix -> prevent).
- **Visual lens:** Step/back trace, before/after values, alias arrows, recursion call tree, exception unwinding; compare a wrong and right trace.
- **Practice mix:** **prediction** (what is printed?), **trace** (which line changes `total`?), **debug** (repair failing code), **explain** (why did this return the wrong value?).
- **Build:** **Fix-It Pack:** five small programs with failing tests: off-by-one loop, wrong branch, mutation/alias, missing return, bad boundary. Each has graduated hints and hidden tests.
- **Gate:** diagnose one unseen bug with a trace; write a test that catches it; explain the fix.
- **Reuse:** bug-hunt lab, Practice examples/traces, existing "Read code like a computer" and "Debugging with tests and traces" lessons.

#### Stage 3 · Data and patterns (34 hours)

- **Goal:** choose a data structure or algorithm pattern, implement it, check examples, and reason about cost.
- **Concepts:** arrays vs hash maps vs sets; two pointers; sliding window; binary search and binary search on answer; recursion and backtracking; stacks/queues; linked lists; trees and traversals; graphs (BFS/DFS, topological sort); dynamic programming basics; time/space complexity; invariants.
- **Visual lens:** VisuAlgo-style editable storyboards for each pattern; pointer movement; hash bucket collisions/insertion; recursion tree; graph frontier; DP table fill; value changes; trace of the learner's own code.
- **Practice mix:** pattern recognition from mixed problems (interleaving); predict next state; write code; spot the complexity bug; compare two solutions; timed "explain the invariant."
- **Build:** **Search and organize:** a small library/notes index with search, ranking, and a report; one feature must use a hash map and one must use binary search or sorting with a clear invariant. Alternatively, a route-finding lab on a small graph. Milestones include tests and a short complexity note.
- **Gate:** solve a new problem of each core pattern; explain one invariant; read a trace and name complexity. Reuse Pattern Lab and Interview sprint.
- **Reuse:** hash maps, two pointers, sliding window, binary search, recursion, DP, trees/graphs, complexity lessons; Algorithm Studio; problem bank.

#### Stage 4 · SQL and data modeling (18 hours)

- **Goal:** model data, write correct queries, and explain what the database does.
- **Concepts:** tables, keys, relationships; `SELECT`, filtering, sorting, limits; joins; aggregation and `GROUP BY`/`HAVING`; subqueries/CTEs; `NULL` rules; schema design and normalization basics; indexes and query plans; transactions and constraints.
- **Visual lens:** join animation with table rows; query result diff; step through row filtering; query-plan tree; schema diagram linked to queries and code.
- **Practice mix:** predict query results; fix a wrong join or aggregation; write a query from a question; explain why an index helps or hurts; read a simple query plan.
- **Build:** **Personal tracker** (reading, expenses, or workouts) with a normalized schema, seeded data, reports, and 10 tested queries. A small Python/Ruby/JS program can call it through the existing SQL cell or local server runtime.
- **Gate:** design a small schema; write a join + aggregate query; fix a duplicate-row bug; explain one invariant and one index choice.
- **Note:** SQL uses a **statement/result-diff** model, not the source-line trace model. Do not fake line stepping for SQL. [trace coverage](trace2-language-coverage.md)

#### Stage 5 · Git, Linux, and HTTP backend (36 hours)

- **Goal:** build and test a small backend service and work like a developer.
- **Concepts:** shell navigation and files; permissions and processes; environment variables and secrets; Git commits, branches, merges, conflicts, and pull-request hygiene; HTTP methods/status/headers; REST/JSON APIs; validation; authentication and sessions; password hashing; authorization basics; common web risks (injection, XSS, secrets in logs); storing data; pagination; caching basics; logging; unit and integration tests.
- **Visual lens:** Git commit graph; HTTP request/response timeline; auth/session sequence; validation flow; database call map; log line with sensitive data redacted.
- **Practice mix:** shell/Git command drills; read a failing test; write a route/handler; predict status codes; debug an auth flow; find a security flaw in a small diff.
- **Build:** **Notes API** with create/read/update/delete, validation, auth, tests, structured errors, and a README with request examples. The flagship runs in Go; Python and Ruby are alternate implementations for their spines. TypeScript/JavaScript waits for its runtime and capability row. The project runs locally through the server runtime with a SQLite or local JSON store; no cloud account is required.
- **Gate:** add one endpoint with tests; fix one failing auth/validation test; explain the request-to-database path with a diagram; pass a small security review of the learner's code.
- **Reuse:** SQL cell, local server/runtime, files/library, diagnostics, method catalog, code review styles.

#### Stage 6 · Systems language and concurrency (32 hours)

- **Goal:** understand memory and concurrency beyond a single script; write efficient, robust programs.
- **Concepts:** packages/modules and project layout; error handling idioms; stack vs heap; value vs reference; ownership, borrowing, and lifetimes (Rust); slices/strings/UTF-8; concurrency model: goroutines/channels (Go), async/event loop (TypeScript/JavaScript), or threads/ownership (Rust); race conditions; benchmarking; profiling basics; dependency hygiene.
- **Visual lens:** stack/heap frames; ownership move/borrow diagram; goroutine/event-loop timeline; shared-state race trace; memory growth chart; benchmark comparison (observed, not decorative).
- **Practice mix:** predict what compiles or prints; fix a race or deadlock; trace an ownership move; write a concurrent worker; explain a performance measurement.
- **Build:** choose one: **Log analyzer** (stream a large log, parse/filter/aggregate concurrently, report top errors), **key-value store** (in-memory store with persistence and tests), or **CLI tool** with subcommands and tests. Use Go for the flagship or Rust for the systems alternate.
- **Gate:** write a concurrent program with tests; explain one race or ownership rule; diagnose a bug with an observed trace/measurement.
- **Honest status and fallback:** Trace for Go and Rust is research/limited in the current repository. A Phase 0 spike must prove one real transport (for example Delve for Go or LLDB/DWARF for Rust). If neither is reliable by the end of Phase 1, Stage 6 ships with a clearly labelled source-level code/flow model and benchmark evidence, not a fake live debugger. [trace coverage](trace2-language-coverage.md)

#### Stage 7 · Production and capstone (40 hours)

- **Goal:** turn a project into a reliable, understandable artifact that another person can run.
- **Concepts:** configuration and secrets; containers and reproducible setup; tests in CI; structured logging and health checks; basic observability; deployment options; backup and recovery; code review; technical writing; architecture diagrams; dependency and license hygiene; cost and safety limits.
- **Visual lens:** request flow with dependency annotations; CI pipeline stages; log/trace correlation; deployment topology; failure recovery timeline.
- **Practice mix:** write a runbook; review a diff; fix a flaky test; diagnose a failing health check; add a metric/log; shrink a container or explain why not.
- **Build (capstone, choose one):**
  - **Service capstone:** tested API + database + auth + CI + Dockerfile + README + architecture diagram + health check + a short demo script. Deploy locally or to a learner-chosen host.
  - **Systems capstone:** Rust/Go command-line tool or service with tests, benchmarks, packaging, error reporting, and a clear README.
- **Gate:** a second person or an automated rubric can build, test, and use the artifact from the README; the learner explains one failure mode and one design tradeoff with evidence.
- **Honest status:** browser-only code cannot run Docker or open arbitrary network ports. Terminal, container, database-server, and deployment steps need the optional local server or a guided local environment; the UI must show this boundary clearly.

#### Stage 8 · Interview and career (18 hours)

- **Goal:** communicate reasoning and turn projects into credible proof.
- **Concepts:** solving aloud; clarifying requirements; examples and edge cases; complexity explanation; debugging under observation; system-design vocabulary (client/server, storage, caching, queues, tradeoffs); take-home hygiene; behavioral stories; portfolio and resume evidence; open-source participation and code review.
- **Visual lens:** think-aloud timeline with the learner's code and trace; architecture whiteboard templates; before/after resume project bullets linked to evidence.
- **Practice mix:** timed prediction/trace/write sets; two recorded mock interviews (one problem, one project deep-dive); one code review; one open-source issue or contribution plan.
- **Build:** **Portfolio packet:** two polished artifacts, a trace-backed explanation of a hard bug, a skills evidence map, and a 90-second project demo.
- **Gate:** two mock interviews with a rubric; one code-review artifact; the portfolio explains what was built, tested, measured, and learned.
- **Honesty rule:** no completion certificate claims job readiness. Optional verified checks test specific skills; they do not guarantee hiring.

### 4.4 Cross-cutting learning skills

The existing **Learning to Learn** course becomes required in Stage 0–1 and remains open anytime:

- attention and environment; working memory and cognitive load;
- spacing and retrieval practice (feeds Recall Deck);
- interleaving patterns (feeds Stage 3 practice);
- self-explanation and teach-back (feeds Explain It Back);
- worked examples that fade (feeds Stage 1 scaffolding);
- deliberate practice and error logs (feeds Worth-a-Retry);
- sleep, breaks, and realistic plans.

**Study Board** maps these techniques to three moves: **Predict**, **Stress**, **Teach**. Every stage includes at least one Study Board suggestion, but the board stays a helper, not a lock.

### 4.5 Lesson and content quality contract

A 2.0 lesson is not done until all of these are true:

| Check | Requirement |
| --- | --- |
| **Outcome** | One learner-visible outcome, linked to one concept ID and prerequisite concept IDs |
| **Length** | Short explanation; target 5–8 minutes of reading before practice |
| **Code truth** | Every code block runs in its advertised language; every stateful example has a canonical trace fixture that matches the trace engine |
| **Exercise mix** | At least one predict item, one write/fix item, and one explain item; checkpoint included |
| **Hints** | At least two graduated hints that point at evidence; full solution only after an attempt |
| **Misconception** | One common wrong belief and a targeted counterexample |
| **Retrieval** | At least two recall cards or a retrieval task that feeds the shared ledger |
| **Language variants** | Shared concept ID; language-specific syntax stays in the variant; capability registry controls what is offered |
| **Project link** | The concept appears in at least one stage project or is marked optional enrichment |
| **Accessibility** | Keyboard reachable, visible focus, alt text for diagrams, captions for narration, screen-reader text for traces, reduced-motion path |
| **Phone** | Usable at 390 px; no horizontal overflow; editor and trace mode switch keeps place |
| **Sources** | Official reference or authoritative source linked; last reviewed date; author/owner |
| **Privacy** | No hidden telemetry; external code sharing off unless the learner opts in |

**Reject:** lessons that only read well, quizzes that test trivia without code, trace fixtures that are hand-written drawings instead of real traces, hints that contain the full answer, and examples that fail in the advertised runtime.

### 4.6 Current lesson and track migration blueprint

The current Learn catalog has 253 lessons across 16 tracks: 17 lessons in `app/curriculum.js` (4 core tracks) and 236 in 12 content tracks. Migration maps tracks and concepts, not just lesson titles. No legacy content is deleted before its replacement passes the same gate and has a redirect or alias.

| Current track(s) | Lessons | 2.0 target | Disposition |
| --- | ---: | --- | --- |
| Start here | 2 | Stage 0 and Stage 2 reading | **Reuse and upgrade**: add prediction, trace scene, explain-back; remove generic setup copy |
| Programming fundamentals | 6 | Stage 1 | **Reuse core**: rewrite to concept IDs, add graded exercises, trace steps, and recall cards |
| Pattern Lab | 6 | Stage 3 | **Reuse and upgrade**: add storyboard, compare view, and transfer checks |
| Interview sprint | 3 | Stages 2–3 and 8 | **Reuse**: keep as practice/interview bridges; add mock-interview prompts in Phase 4 |
| Learning to Learn | 10 | Stage 0 required + cross-cutting | **Reuse**: link each lesson to the study habit it supports; no duplicate study-skills course |
| The Ruby path | 19 | Stages 1–3 (Ruby alternate) | **Reuse**: map to shared concepts; add trace fixtures and exercises |
| Ruby Mastery | 30 | Stage 3/6 deep dives (Ruby alternate) | **Merge and rewrite**: deduplicate overlapping lessons; keep as deep electives, not mandatory path |
| The Rails path | 11 | Stages 4–5 and web capstone (Rails alternate) | **Rewrite and expand**: add SQL/HTTP/security/project milestones and tests |
| Rust quick start | 12 | Stages 1–2 transfer (systems alternate) | **Reuse**: add prediction/trace evidence; install checks for toolchain |
| Rust Mastery + Rust: The Deep Path | 60 | Stages 3, 6–7 (systems alternate) | **Merge**: build one shared concept map from both tracks, retire duplicate lessons, add systems projects |
| Rustlings Rebuilt | 16 | Stages 1–3 practice lab | **Reuse as optional drills**: feeds recall and practice; not a required path |
| Rustlings 6.5.0 official port | 25 | Reference and archive | **Keep as reference**: no new authoring; not in the flagship path |
| The Go path | 12 | Stage 1 transfer and Stage 5 | **Reuse**: map to shared concepts and Go-specific trace fixtures |
| Go: The Deep Path | 36 | Stages 5–7 flagship backend spine | **Reuse and extend**: add HTTP, SQL, Git, concurrency, and project milestones |
| The Forge Line | 5 | Stages 2–3 enrichment | **Keep only if mapped**: convert to challenge lab or archive after concept mapping |
| **Total** | **253** | | |

**Authoring estimate (order of magnitude, not a commitment):**

- **Reuse with the 2.0 contract:** roughly 130–150 existing lessons (core tracks, language paths, Learning to Learn, selected Go/Rust/Ruby deep lessons). Each needs concept tagging, code/trace verification, at least one practice + recall item, and accessibility text.
- **New lessons:** roughly 55–70, mostly Stage 4 SQL/data modeling (12–15), Git/Linux/HTTP foundations (20–25), Stage 7 production/Docker/CI/observability (8–10), Stage 8 career and interview artifacts (6–8), and project orientation (6–9).
- **Merge or archive:** roughly 30–45 overlapping Rust master/deep and Ruby deep lessons, plus the archived Rustlings port. Use the shared concept map as the deduplication key.

**Order of work:** Phase 1 migrates Start, Programming fundamentals, Learning to Learn, and the first Go/Ruby/JS transfer lessons; Phase 2 migrates Pattern Lab, Ruby/Rails, and Go; Phase 3 migrates Rust and systems deep tracks; Phase 4 migrates Interview sprint and career material. Remove a duplicate only after its replacement is published and its old URL redirects.

---

## 5. Unified product design

The goal is one basket, not three products wearing one logo. Every surface uses the same lesson, concept, trace, evidence, and learner ledger.

### 5.1 Today (the front door)

Replace "pick a page from the navigation" with a calm command center:

- **Continue:** one next lesson, project milestone, or practice item with a plain reason.
- **Review due:** Recall Deck due count and a 5-minute mixed review option.
- **Active project:** current milestone, next test, and time since last edit.
- **One weak spot:** highest-value concept missing Predict/Debug/Explain evidence, with a one-click drill.
- **Plan:** weekly intention and a realistic time estimate; no guilt when a day is missed.
- **Recent trace insight:** one sentence from the last run, if useful ("Your loop skipped the last item because...").

Reason lines are mandatory: every recommendation says why. No opaque score.

### 5.2 Lesson workbench

A lesson opens as one workbench with three stable regions:

- **Concept region:** goal, short explanation, diagram, reference link, and "why this matters" line.
- **Editor region:** the learner's code or starter code; run/step/test controls; prediction lock.
- **Visual region:** Execution Scene, trace, value changes, narration, or project test output, depending on the step.

Behavior rules:

- **Predict lock:** for configured checks, Run/Step is available after a prediction is committed or after "I don't know, show me." Store the delta.
- **No jump:** revealing output or a scene never resizes or covers the editor. Panels scroll inside their own space.
- **Step in place:** the learner can step the trace without leaving the lesson or losing the cursor.
- **Fade the scaffold:** early lessons show worked examples and highlighted lines; later lessons ask for more before showing help.
- **Switch representation:** Read / See / Build / Teach controls keep the same concept and evidence. The learner never loses their spot.
- **Phone:** Concept / Code / Visual become tabs or sheets with one-tap return to the same cursor and scroll position.
- **Finish:** completion needs the checkpoint plus a short "what I learned / what still confuses me" note; this writes to the learner ledger once.

### 5.3 Visual execution lab

Build on the existing Execution Scene, trace atlas, value changes, Trace Walkthrough, and X-Ray flow. The 2.0 additions are focused on learning value:

1. **Truthful state view.** Line cursor, source view, call stack, local variables, heap objects, references/aliases, mutated fields, and output. Mark unknown/optimized-out values as unknown; never invent them. [15]
2. **Time travel.** Forward/back, jump to next change, jump to call/return/exception, run comparison. A timeline marks changes, calls, outputs, and errors.
3. **"Now" card and why text.** One sentence says what changed and why; expand for the full heap graph and trace facts. Use existing value-change explanations and extend them with "what to look at next."
4. **Prediction markers.** A trace can stop before a step and ask "what happens next?" or "which line runs next?" The learner answers before the trace advances.
5. **Divergence debugging.** For practice, compare the learner's trace with a reference trace at the first differing step: values diverge here, not at the final output.
6. **Error unwinding.** Show the call stack at the throw and each unwind/cleanup step; connect to the compiler/runtime message and the source line.
7. **Recursion and data structures.** Render a recursion tree, stack frames, tree/graph traversal frontier, linked-list pointers, hash buckets, and DP table fills. Reuse the canonical step model; do not create a second trace format.
8. **Algorithm storyboards (VisuAlgo-style).** For each core pattern: editable small input, step/play controls, prediction stops, invariant highlight, complexity note, and a training question generated from the same model. [23]
9. **Non-code visual models.** SQL join/result diff and query-plan tree; Git graph; HTTP request/response timeline; auth sequence; shell command effect; container/CI pipeline. These use separate event models and are labelled separately from source-line trace. [trace coverage](trace2-language-coverage.md)
10. **Narration and captions (Scrimba Explain-style).** A short narrated visual explanation is generated from the verified lesson script, trace snapshots, and diagram; it never substitutes for the live trace. It ships with captions and a text transcript. [29][30]

**Progressive disclosure levels** for every scene:

- **Level 1 — Now:** code line, one-sentence change, key value, output.
- **Level 2 — State:** variables, call stack, prior/current diff.
- **Level 3 — Model:** full heap/references, aliasing, recursion tree, timeline, complexity note.

**Accessibility:** every scene exposes a structured text summary and live region; keyboard controls match buttons; animations respect reduced motion; color is never the only signal; canvas has an accessible DOM/table alternative. [value-changes](value-changes.md)

### 5.4 Practice, debugging, and review

Practice uses the existing seven-stage loop (`find -> read -> code -> run -> judge -> fix -> next`) plus 2.0 evidence and visual hooks.

| Exercise kind | Learner does | Automatic check | Memory evidence |
| --- | --- | --- | --- |
| **Predict** | Choose or type expected output/state before run | Exact or normalized value match; explain delta | Prediction result |
| **Trace** | Answer a line/step question on a real trace | Step facts from canonical trace | Concept trace evidence |
| **Write** | Implement a function/program from a spec | Public + hidden tests; first failing case explained | Build evidence |
| **Debug** | Fix broken starter code | Failing tests turn green; diagnosis prompt | Debug evidence |
| **Explain** | Explain why the result happens; optional voice | Rubric/self-check; optional AI coach asks one probing question | Explain evidence |
| **Extend** | Add a feature or optimize after the base solution | New tests + complexity/measurement check | Transfer evidence |

**Hint ladder** (same rule everywhere):

1. **Clarify:** restate the goal and point at the exact input/output.
2. **Point:** name the line or concept to inspect; ask one question.
3. **Plan:** give a partial outline or counterexample, not finished code.
4. **Reveal:** only after an attempt; show the solution with an explanation and schedule a "Worth a Retry" review.

**Solution Compare** stays after solving: two or three approaches, complexity, and the invariant each protects. **Worth a Retry** uses the same ledger so a peeked solution becomes a real future task.

### 5.5 Project Studio and portfolio

Projects are the proof layer of the curriculum. Keep the scope small enough to build on Codefield's strengths.

- **Project manifest:** title, goal, language(s), milestones, acceptance tests, rubric, estimated time, required/optional tools.
- **Milestones:** each one has a clear "done" check, tests where possible, and a short reflection prompt.
- **Workspace:** reuse Files, the shared editor, and runtime controls; add a project runner that executes the project's test command. Browser-safe projects run in the browser or local workers; terminal/Docker/database-server projects require the optional local server and show a clear setup check.
- **Tests first:** learners see failures, then make them pass; hidden tests check important edges.
- **Code review:** a deterministic review (naming, dead code, repeated work, missing edge test, obvious security risk) plus an optional human/AI review using the hint rubric.
- **Portfolio artifact:** every finished project creates a local page or export with the description, tests, key trace, architecture diagram, and learner reflection. Export as Markdown/JSON; optionally share through a URL hash like the existing share snapshot.
- **No fake deployment:** local run success is not "deployed." Show the exact environment and what was verified.

### 5.6 Coach 2.0: grounded, Socratic, visual

The existing coach already has task allowlists, bounded context, free/server/offline providers, and code-sharing controls. 2.0 adds a learning policy.

**What the coach receives:** current lesson objective and concept, learner code/selection, latest run result, trace summary, failing test, learner's prediction/hint history, and the current project milestone. Keep the existing bounded context and privacy rules. Do not send public-service code unless code sharing is on.

**What the coach does:**

- **Asks before telling:** one question that moves the learner to the next useful observation.
- **Uses the evidence:** quotes the exact line, failed case, value change, or trace step. "Your `seen` map is correct; the bug is the off-by-one on line 7. What does `i < nums.length` do on the last pass?"
- **Drives the visual:** "Show me this step" selects the canonical trace and highlight; it does not generate a fake animation. If a concept diagram is generated, label it as a concept illustration, not observed execution.
- **Respects the hint ladder:** the same four levels; it cannot skip to a complete answer for a graded task unless the learner chooses Reveal after an attempt.
- **Evaluates teach-back:** compares the learner's explanation to a short rubric, points out one missing idea, asks one probing question, and never pretends to be a human teacher.
- **Records learning events:** hint level used, reveal, retry scheduled. AI output is never the authority on correctness; tests, trace facts, and the learner's code are.
- **Works without AI:** deterministic hints, examples, tests, offline coach, and the existing free/server/offline chain remain. A learner can turn AI off entirely and still complete every required step.

**AI safety and honesty:** prompt-injection resistance (workspace content is data, not instructions); no hidden telemetry; clear provider status; no guarantee that generated hints are correct; code is never run automatically from a suggestion; generated narration comes from reviewed lesson assets.

### 5.7 Review, mastery, and motivation

**Recall Deck v2** extends the existing SM-2-inspired deck:

- Cards come from quizzes, checkpoints, failed tests, wrong predictions, revealed solutions, and teach-back gaps.
- Each card links back to the source lesson or exercise.
- Card types: quiz, predict-the-output, next-step, spot-the-bug, short write-from-memory, explain-the-why.
- Missed cards return with **Again** only; revealed solutions enter **Worth a Retry**.
- A five-minute mixed drill is opt-in: due cards + one bug or predict item + one earlier problem.

**Mastery Map:** a simple map of concepts and evidence levels rather than a single percent. Show "ready for the next stage," "needs one debug check," "needs review," or "not started." Explain why.

**Momentum:** quiet XP/levels or streak days are allowed as a secondary signal. Rules:

- Streak freezes and rest days are visible and kind.
- No default global leaderboard, league demotion, or countdown pressure.
- XP comes from evidence (predict, fix, explain, build, review), not page views.
- Local-first: progress stays in the browser/backup unless the learner chooses otherwise.

### 5.8 Phone, voice, offline, and accessibility

- **Phone:** Today, Lesson (Concept/Code/Visual tabs), Trace step controls, Practice run/fix, and Recall are fully usable. Sheet navigation returns to the same cursor and scroll position.
- **Voice:** keep the existing deterministic editor/voice commands; add "explain this step", "what changed?", "read my feedback", "start prediction", and "next trace step" with reviewable actions and captions.
- **Offline:** stages, lessons, traces, tests, projects using browser runtimes, and Recall work offline. Clearly mark local-server-only features (Docker, terminal, network, compiled toolchains that need the server) and queue nothing silently.
- **Accessibility:** WCAG 2.2 AA target for new surfaces; keyboard parity; screen-reader summaries for diagrams/traces; captions/transcripts; reduced motion; no color-only states; readable font sizes; 44 px touch targets.
- **Localization:** content strings separate from code; English first, but extension points and number/date formats planned.

---

## 6. Architecture and content contracts

### 6.1 Reuse map

| Existing module or contract | 2.0 use | Change policy |
| --- | --- | --- |
| Editor/workspace (`app/workspace-editor.js`, editor model) | Lesson, Practice, Project Studio | Reuse; no second editor |
| Run result and status (`app/run-result.js`, `run-text.js`, `status-message.js`) | All run/test feedback | Reuse narrow core |
| Canonical trace (`src/trace-contract.js`, `trace-normalize.js`, adapters) | Step scenes, prediction stops, compare, project demos | One trace model; no lesson-only trace format |
| Execution Scene / Trace Atlas / value changes | Visual region, trace history, explanation | Extend with progressive disclosure and prediction markers |
| Method explorer / catalogs | Method understanding in lessons and practice | Reuse; capability-gated |
| Recall Deck and learner ledger | Reviews, evidence, mastery map, Today | One ledger; migrate old keys; retire duplicates |
| Study Board / Learning Lab / Motion | Study plan, learning modes, guided first path | Reuse; part of 2.0 loop |
| Capability registry (U02) | Gate every feature by language/status | Trace becomes `ready` only after evidence passes |
| Open Learning Pack SDK | Lesson, project, and course packs | Add format v2 fields; keep v1 import |
| Files, backup, share snapshot | Projects, portfolio export | Reuse local-first storage and safe sharing |
| Coach boundary (`/api/ai/assist`) | Hint ladder, explain-back, visual request | Add policy layer; keep task allowlist and privacy rules |
| Book Studio | Reference reading and project guides | Optional companion; not a second course player |

### 6.2 Learning graph, evidence, and ownership

Existing modules keep ownership. 2.0 does not add a second ledger, a second scheduler, or a second recommendation engine.

| Concern | Owner after 2.0 | Change |
| --- | --- | --- |
| Learner ledger and migration | `app/learner-state.js` | Single write path for evidence; extend event schema; keep existing legacy-key import |
| Concept catalog and prerequisites | new pure `app/learning-graph.js` | Data and pure lookups only (`concepts`, prerequisites, stage lookup); no mastery writes, storage, DOM, or scheduling |
| Mastery projection | existing `computeMasteryMap` in `app/learning-loop-model.js` | Reads ledger evidence + concept catalog; exposes `masteryFor(conceptId)` and `weakConcepts(limit)`; no separate mastery store |
| Review scheduling | `app/recall-model.js` + Recall Deck | Stay the only scheduler; Recall v2 adds card types plus `source` and `conceptId`; v1 cards keep their IDs and stay reviewable |
| Next action | `app/learning-loop-model.js` + `app/learning-loop.js` | Widen the existing `nextBestAction` (already in `learning-loop-model.js`) to include due reviews, weak concepts, and active project; keep `app/next-step.js` as the surface/route helper, not a second recommender; return one item plus a plain reason |
| Path ritual and study plan | Motion mode, Study Board | Consume `learning-loop-model` output and ledger projections; do not keep private completion maps |
| Today and Progress surfaces | New view layer | Read-only views over `learning-graph` and ledger; no new state store |

**Data model:**

- `concepts`: `{id, title, prerequisites[], stage, languageNeutral, misconceptions[], resourceRefs[]}`.
- `evidence`: `{learner, conceptId, level, source, result, attemptId, timestamp, confidence?}` stored in the shared learner ledger.
- `computeMasteryMap(state, concepts)` stays in `app/learning-loop-model.js` and returns `masteryFor(conceptId)` (highest confirmed level plus missing evidence) and `weakConcepts(limit)`.
- `nextBestAction({goal, dueReviews, weakConcepts, activeProject})` lives in the same module and returns one item plus a plain reason; `app/learning-loop.js` renders it and `app/next-step.js` only routes the chosen step.
- `scheduleReview(card, rating)` stays in the existing Recall model and reuses its rules.

**Legacy migration:** `codefield.learner.v1` remains the primary ledger. Existing course keys (for example `codefield.learn.v1`) are imported once and stay untouched as a read-only fallback until at least one release after Phase 2. All 2.0 writes go to the ledger. Recall Deck keeps its own `codefield.recall.v2` state and existing `RECALL_LEGACY_STORAGE_KEY` normalization; existing card IDs from `recallCardId(lessonId, sectionIndex)` remain valid aliases, so no review history is lost.

**Rule:** no surface keeps its own completion map for 2.0 cards. Legacy keys are migrated read-only until retired.

### 6.3 Open Learning Pack 2.0 fields

Extend `format: "open-learning-pack"` in a backward-compatible way:

| Field | Purpose |
| --- | --- |
| `concepts[]` | Shared concept IDs, prerequisites, misconceptions, language-neutral summaries |
| `lessons[].steps[]` | Ordered step types: `read`, `predict`, `trace`, `debug`, `explain`, `build`, `quiz` |
| `lessons[].traceFixtures[]` | Canonical input/code fixtures with expected semantic facts, not screenshots |
| `lessons[].practice[]` | Exercise definitions for write, debug, trace, predict, explain, extend |
| `lessons[].hints[]` | Graduated hints with level and evidence pointer |
| `projects[]` | Milestones, acceptance tests, rubric, artifact, prerequisites |
| `media[]` | Diagram references, alt text, narration script, transcript/captions |
| `review[]` | Retrieval cards and transfer checks tied to concept IDs |
| `languages` / variants | Shared concept with per-language syntax/tests, capability-gated |
| `metadata` | Author, license, reviewedAt, source URLs, estimated minutes, version |

**Validation must be executable:** a pack validator runs schema checks, compiles/runs every example and test, checks trace fixtures against the canonical trace engine, checks links/IDs/prerequisites, and rejects missing accessibility text, missing hints, or unverified answers. Do not accept hand-authored "expected trace" JSON without running the fixture.

### 6.4 Capability plan

Current status at the time of writing: Run is ready for 10 languages, Trace is `limited` for many languages and unavailable for Crystal/Elixir, and the trace picker stays closed. [capability matrix](capability-matrix.md) [trace coverage](trace2-language-coverage.md)

**2.0 trace tiers:**

- **Tier A — visual trace ready:** JavaScript, Python, Ruby. Close the Trace 2.0 gate only when core goldens, frame/reference facts, UI/accessibility, and browser journey tests pass. These three languages support the flagship Stages 0–2 immediately.
- **Tier B — systems trace:** add Go, Rust, TypeScript, and Java using a real debugger/instrumentation transport (Delve, LLDB/DWARF or equivalent, source-map JS, JDI) with an honest feature matrix: values/frames/call-return at minimum; optimized-out values shown as unknown. Do not label a language ready before this passes. [trace coverage](trace2-language-coverage.md)
- **Tier C — long tail:** C/C++/C#/Crystal follow only after a transport is proven; Elixir stays export-only/unavailable until a runtime exists.
- **Non-source models:** SQL uses statement/result diff and query plan; Git uses commit graph events; HTTP uses request timeline; shell uses command effect. They are first-class visual models but not line trace.

**Priority rule:** depth in Tier A + flagship backend languages beats eleven shallow trace adapters. Every capability cell must keep its honest status and next step.

### 6.5 Project runner and local execution contract

Project Studio and local-only milestones execute manifest-declared commands through the local server only under this contract. Tests for the contract are a Phase 2 exit requirement; without them the runner does not ship.

| Control | Rule |
| --- | --- |
| Workspace scope | Runner receives a project ID, resolves the workspace root itself, and rejects absolute paths, `..`, and symlink escapes |
| Commands | A reviewed project manifest declares exact argv arrays for `test`, `build`, and optional `start`; no arbitrary shell strings or learner-invented commands in v1 |
| Consent | First run shows the project, exact command, working folder, network need, and tool chain; the learner opts in once per project and can revoke in one step |
| Limits | Defaults: tests 30 s, build 120 s, start 60 s to become ready; bounded output, memory/process limits, and full process-tree kill on timeout or cancel |
| Network | Off for `test` and `build` unless the milestone declares `network: true`; `start` binds loopback (`127.0.0.1`) only |
| Docker | Separate opt-in adapter; project image only; mounts the project folder only; no privileged mode, host network, or extra host mounts |
| Missing tools | Setup check reports the missing runtime or Docker; the milestone stays "blocked on setup" and is never marked passed |
| Evidence | Returns exit code, bounded stdout/stderr, failing test names, and duration; an empty command never counts as a pass |

Remote or cloud execution is out of scope for 2.0. Sharing a local-runner URL is unsupported.

### 6.6 Performance, security, and trust budgets

- **Keep current performance gains.** Do not regress the existing static cold-load, route bundle, CSS, and startup budgets. New visual scenes load on demand and never block the editor's first paint. [performance notes](performance-notes.md)
- **Run isolation:** browser workers and local runtimes are not a strong sandbox for untrusted code. [next pass](next-pass.md) Project Studio and server features must state their limits; follow the contract in 6.5 for terminal/container execution.
- **Content and package trust:** imported Open Learning Packs are untrusted input; validate schemas, limits, paths, and code execution consent. Keep existing sanitization for rendered text.
- **Privacy:** local-first by default; public free AI receives no code until opted in; exports/backups exclude secrets; no hidden analytics. Keep redaction for logs and errors (`app/redact.js`).

---

## 7. Delivery plan

Build in vertical slices that each produce a usable learning loop. Do not start with a giant content migration or a new LMS.

**Team and effort assumptions.** Calendar ranges assume 2–3 full-time-equivalent contributors: one product/curriculum owner, one to two learning engineers who can write and test lessons and trace fixtures, one frontend/platform engineer, plus part-time runtime/trace and QA/accessibility support. If one person builds this with agent support, commit only to Phase 0 + Phase 1 until it ships and passes a learner pilot.

**Smallest shippable 2.0 MVP (cut line).** Phase 0 + Phase 1 only: Stages 0–2 in Python with JavaScript/Ruby variants where the shared concepts already exist, Today, prediction lock, one progressive trace scene, Recall v2, BookBot and Fix-It Pack, and the hint-ladder skeleton. Not in the MVP: Project Studio runner/Docker, SQL/Git/HTTP stages, Tier B trace, career/portfolio, hosted checks. Later phases start only after the MVP passes its exit gate and learner pilot. Critical path: content authoring, trace truth, and the evidence ledger; visual polish, coach policy, and project schema can proceed in parallel.

### Phase 0 · Contract and foundation (2–3 weeks)

- Freeze this spec decision set and name owners.
- Run a time-boxed trace transport spike for Go (for example Delve) and Rust (for example LLDB/DWARF); record a go/no-go for Phase 3. Confirm Go as the backend default and TypeScript as a deferred alternate.
- Write the learning graph + evidence schema and add it to the shared learner ledger; define migration from legacy keys and confirm existing `learning-loop-model` (next best action) and Recall ownership.
- Extend Open Learning Pack to v2 with validator checks; add a tiny reference pack.
- Add prediction lock and Recall Deck v2 card types behind a setting.
- Make a trace scene default inside one Learn lesson and one Practice problem for JS/Python/Ruby; add accessibility text.
- Add the measurement harness (event shapes + local export, no telemetry).
- **Exit gate:** one lesson works end to end on desktop and phone: read -> predict -> step -> explain -> practice -> recall. Tests and browser journey pass; no regression in existing gates.

### Phase 1 · Foundations and Today (6–8 weeks)

- Build Today + Next Best Action with plain reason lines.
- Ship Stages 0–2 in Python, with Ruby and JavaScript language variants for the shared concepts.
- Add the BookBot and Fix-It Pack projects with tests, rubrics, and milestones.
- Add progressive trace scene controls (Now/State/Model), trace comparison, error unwinding, and prediction stops.
- Ship the Coach 2.0 hint ladder, evidence packet, and "show this step" in the lesson workbench; keep offline/free/server paths working.
- Add Learn lessons for study skills links and review prompts.
- **Exit gate:** a new learner can go from Today to Stage 2 gate without leaving the loop; 2.0 lesson contract passes for every shipped lesson; browser gate passes on desktop and phone; pilot with real learners begins.

### Phase 2 · Data, SQL, and backend (8–10 weeks)

- Ship Stage 3 (patterns/storyboards + compare) and Stage 4 (SQL visual model and tracker project).
- Ship Stage 5 in Go as the committed backend spine (Python and Ruby remain their own spine implementations; TypeScript/JavaScript stays deferred until a runtime, source-map trace, and capability row exist).
- Extend Project Studio: manifests, milestones, tests, code review lite, artifact page.
- Implement the project runner contract in 6.5 and test it: scoped workspace, manifest argv commands, consent, limits, network policy, setup checks.
- Add HTTP, Git, SQL, and shell visual models as separate event types.
- Add Worth-a-Retry queue and solution compare into Practice.
- **Exit gate:** learner builds and tests the Notes API locally through the runner contract; trace evidence for Go meets the capability rule or is clearly labelled limited; runner contract tests pass; no dead lesson fields.

### Phase 3 · Systems, concurrency, and capstone (8–10 weeks)

- Ship Stage 6 in Go as the flagship systems spine and keep Rust as the alternate track; use the Phase 0 transport spike to decide which language gets a live Tier B adapter first.
- Add the Tier B trace adapter for the first proven language, or ship the clearly labelled source-level fallback chosen at the Phase 1 gate; update the capability registry only after tests pass.
- Add Stage 7 production and capstone templates; local-server setup checks for terminal/Docker/database; runbook and architecture diagram tasks. Ship the opt-in Docker adapter only if the Phase 2 runner contract is stable.
- Ship portfolio artifact export and a local demo page for each capstone type.
- **Exit gate:** capstone can be built, tested, and explained from its README; local-server boundary is clear; phase evaluation report written.

### Phase 4 · Career, scale, and proof (6–8 weeks)

- Ship Stage 8 mock interviews, project deep-dives, and code-review artifact.
- Add optional verified skill checks (local first; no accreditation claim). If a hosted check is added later, separate it from local progress.
- Add optional sharing/community features only if learner research asks for them; keep leaderboards opt-in.
- Run the full evaluation: compare 2.0 path against current Learn and a Boot.dev-style reading-only control if feasible; publish honest results including null results.
- **Exit gate:** 2.0 path is complete from Stage 0 to portfolio; evidence of learning is reported; open gaps are documented in the tasklist/matrix.

### Explicitly out of scope for 2.0 v1

- Separate DevOps Engineer and Data Analyst career paths; their basics live in Stages 4 and 7, while advanced cloud, Kubernetes, and BI tooling are deferred.
- A TypeScript/JavaScript backend spine before a runtime, source-map trace, and capability row exist.
- A full LMS with classrooms, grading queues, and institution billing.
- A hosted cloud IDE or always-on remote execution farm.
- A promise of a job, accredited degree, or guaranteed placement.
- Rebuilding every language's method catalog or every legacy track before the flagship path works.
- A default public leaderboard, streak punishment, or social feed.
- Video-first courses or an "AI builds the app for you" mode that skips the learning loop.

---

## 8. Measurement and exit criteria

### 8.1 Learning outcomes

The north-star outcome is **delayed transfer**: the learner can solve a new task or debug new code using a concept after time has passed. Page views and lesson completions are leading indicators, not proof.

| Metric | Definition | Baseline / target direction |
| --- | --- | --- |
| **Time to first real run** | New learner reaches a successful run of their own edit | Keep near current Playground speed; target under 2 minutes in Stage 0 |
| **Prediction accuracy** | Correct prediction before reveal per concept | Track by concept; aim for improvement from first to last attempt |
| **Trace comprehension** | Correct answers about state, next line, and why after stepping | Aim for ≥80% on stage gate checks; diagnose below 60% |
| **Hint independence** | Solved without Reveal; hint level distribution | Reduce average hint level and reveals over a stage |
| **First-pass checkpoint** | Pass on first attempt without reveal | Raise over a stage; do not hide failures |
| **Debug transfer** | Fix a novel bug later with a test/trace | Aim for ≥70% on delayed check; compare to baseline |
| **Project completion** | Finish milestone + rubric artifact | Aim for ≥50% of started projects in pilot, then improve |
| **Delayed recall (7/30 day)** | Due review pass rate and transfer check | Aim for ≥80% at 7 days in pilot; watch decay, not just activity |
| **Drop-off by stage/lesson** | Learners who leave before next step | Locate first cliff; fix the lesson/step, not with guilt copy |
| **Self-rated load** | One-question mental effort after lesson | Keep moderate; if high, simplify the visual layer or split the lesson |
| **Accessibility/phone success** | Task completion with keyboard/phone/screen reader | Zero blocking issues in release gate |

Targets are pilot goals, not claims. Report the measured result after each phase, including negative or neutral results.

### 8.2 Evaluation design

- **Instrument locally:** use the learner ledger and exportable session receipts; no hidden network telemetry. If a pilot opts in to share anonymized results, state exactly what is collected.
- **Compare:** 2.0 path vs current Codefield Learn (and, where feasible, a reading-only Boot.dev-style condition) on delayed transfer, project completion, and hint independence. Use the same content outcomes for fairness.
- **Qualitative:** short interviews with 8–12 learners across beginner, career-switcher, and phone-first groups; watch first-session friction like the existing UX01 study.
- **Content review:** sample lessons each release for code correctness, trace truth, hint quality, accessibility, and reading load.
- **Guardrails:** no regression in current route build, browser journey, unit suite, performance budgets, offline use, or privacy checks. A learning gain that breaks the core workspace is not a win.

### 8.3 Release gates

A phase ships only when:

1. Every shipped lesson passes the content quality contract; every code sample and trace fixture runs in the validator.
2. Every capability offered in UI is backed by the capability registry status `ready` or a clearly labelled simulation/preview.
3. Desktop, phone, keyboard, screen-reader text, captions/reduced motion, offline fallback, and privacy checks pass.
4. Browser journey covers one complete loop from Today through a stage gate and a project milestone.
5. Existing tests, build, claims check, and performance budgets pass.
6. The delivery matrix records what was not tested. No "Done" label hides an unwired feature.

---

## 9. Risks and open decisions

| Risk | Why it matters | Mitigation |
| --- | --- | --- |
| **Scope becomes three products** | Curriculum + visualizer + project IDE + AI + community can stall | One folder path, one ledger, one lesson loop; vertical slices; out-of-scope list is firm |
| **Trace transports are hard** | Go/Rust/C/C++ debuggers differ; optimized values disappear | Tiered capability plan; ship JS/Python/Ruby depth first; label simulations; never fake observed values |
| **Visual overload** | More panels can reduce understanding (Python Tutor's student reports) | Progressive disclosure, prediction before reveal, one-sentence "why", user-controlled detail |
| **Content bottleneck** | 220+ hours of high-quality lessons and projects is large | Start with Stages 0–2; reuse and remap existing content; pack SDK + validator; author small vertical units; measure quality per lesson |
| **"Learning styles" myth** | Labeling learners can reduce flexibility and mislead | Offer modes openly; train in evidence-based study skills; do not diagnose a style |
| **AI gives wrong hints or becomes a crutch** | Erodes learning and trust | Tests/trace are authority; hint ladder; attempt before reveal; show evidence; offline path; evaluate hint independence |
| **Local-server boundary** | Browser cannot run Docker, arbitrary binaries, or open servers | Mark local-only milestones clearly; setup checks; browser fallback for core loop |
| **Motivation design** | Streaks/XP can turn learning into pressure | Calm defaults, optional momentum, no default leaderboard, forgiving rest |
| **Job-readiness claims** | No course can guarantee hiring | Proof-of-work and honest skill evidence; no guarantee claims; verify what employers/learners actually value |
| **Maintenance of 11 languages** | Shallow support everywhere weakens quality | Flagship path + language spines; capability registry; defer long-tail trace |

**Settled in this spec:** Go is the committed backend spine; TypeScript/JavaScript is deferred; Boot.dev's DevOps and Data Analyst paths are out of scope; the MVP cut line and team assumptions are in section 7; project execution must follow the 6.5 contract.

**Open decisions to settle in Phase 0:**

1. TypeScript/JavaScript backend timing: confirm it stays deferred for 2.0, or fund a runtime + source-map trace + capability row as a Phase 3 stretch goal.
2. Rust track timing: full Rust spine in Phase 3 or a smaller ownership/systems module first?
3. Docker adapter timing: ship in Phase 3 after the Phase 2 runner contract passes, or defer until learner research shows a need?
4. Portfolio/share: local artifact only, or optional URL-hash share first?
5. Verified checks: keep local-only, or add a hosted proctored/assessment service later?
6. AI defaults: server/local first, free public fallback, or ask first-run? Keep code-sharing off by default.
7. Legacy track retirement sequence: default is to keep as alternate or archive with redirects; delete only after migration metrics and a release of read-only fallback.

---

## 10. Sources

Product facts and prices change. Sources were checked during December 2026 research and are linked for verification.

### Boot.dev

1. Backend path (Python + Go), 16 courses, 8 projects: https://boot.dev/paths/backend?tech=python-golang
2. Backend path (Python + TypeScript): https://boot.dev/paths/backend?tech=python-typescript
3. DevOps and Data Analyst paths: https://boot.dev/paths/devops?tech=python-golang and https://boot.dev/paths/data-analyst?tech=python
4. Boot.dev teaching model and Boots AI tutor: https://boot.dev/about
5. Python for beginners course: https://boot.dev/courses/learn-python-beginners
6. Training Grounds: https://boot.dev/training
7. Guilds: https://boot.dev/guilds
8. 2026 mechanics and interactive widgets update: https://boot.dev/blog/news/bootdev-beat-2026-08
9. Build an AI Agent in Python: https://boot.dev/courses/build-ai-agent-python
10. Learn AI Coding: https://boot.dev/courses/learn-ai-coding
11. Pricing: https://boot.dev/pricing
12. FAQ and return policy: https://boot.dev/faq and https://boot.dev/return-policy
13. Boot.dev vs Codédex comparison (scope limits): https://boot.dev/blog/education/bootdev-vs-codedex
14. Class Central review of Boot.dev: https://www.classcentral.com/report/review-boot-dev

### Visualization end

15. Python Tutor renderer: https://pythontutor.com/render.html
16. Python Tutor SIGCSE paper: https://pg.ucsd.edu/publications/Online-Python-Tutor-web-based-program-visualization_SIGCSE-2013.pdf
17. Python Tutor current languages and limits: https://pythontutor.com/llms.txt
18. Python Tutor unsupported features: https://github.com/pythontutor-dev/pythontutor/blob/master/unsupported-features.md
19. Student perspectives on Python Tutor: https://kinetik.umm.ac.id/index.php/kinetik/article/view/442
20. Python Tutor effectiveness and overload study: https://journal.binus.ac.id/index.php/commit/article/download/3704/3243
21. Active learning with program visualization: https://link.springer.com/article/10.1186/s41039-015-0014-0
22. Study of programming feedback tools: https://www.microsoft.com/en-us/research/wp-content/uploads/2020/08/09028418.pdf
23. VisuAlgo graph module and training: https://visualgo.net/en/dfsbfs and https://visualgo.net/training
24. Algorithm Visualizer homepage and 2026 dormancy review: https://algorithm-visualizer.org/ and https://hysenlabs.com/projects/algorithm-visualizer-algorithm-visualizer
25. Programiz Code Visualizer: https://programiz.pro/code-visualizer/python and https://programiz.pro/visualizers
26. Programiz Code Visualizer launch and learner feedback: https://programiz.pro/resources/introducing-code-visualizer and https://programiz.pro/resources/our-most-loved-features
27. CS Visualizer: https://cs-visualizer.com/
28. Brilliant Koji: https://brilliant.org/help/features/how-does-koji-work/
29. Scrimba Explain: https://docs.scrimba.com/explain/introduction and https://www.classcentral.com/report/scrimba-explain
30. Scrimba format and pricing: https://scrimba.com/about and https://scrimba.com/our-pricing

### Learning science

31. Dunlosky et al. (2013), Improving Students' Learning With Effective Learning Techniques: https://journals.sagepub.com/doi/full/10.1177/1529100612453266
32. Pashler et al. (2008), Learning Styles: Concepts and Evidence: https://journals.sagepub.com/doi/full/10.1111/j.1539-6053.2009.01038.x
33. Carpenter, Pan & Butler (2022), spacing and retrieval practice: https://www.nature.com/articles/s44159-022-00089-1
34. Bisra et al. (2018), Inducing Self-Explanation meta-analysis: https://link.springer.com/article/10.1007/s10648-018-9434-x
35. Sweller, van Merriënboer & Paas (2019), Cognitive Architecture and Instructional Design: https://link.springer.com/article/10.1007/s10648-019-09465-5

### Competitive landscape

36. Codecademy pricing and AI Builder: https://www.codecademy.com/pricing and https://help.codecademy.com/hc/en-us/articles/44437136852123-AI-Builder-FAQ
37. freeCodeCamp certifications: https://www.freecodecamp.org/ and https://www.freecodecamp.org/news/introducing-freecodecamp-checkpoint-certifications
38. Exercism tracks and Insiders: https://exercism.org/tracks and https://exercism.org/insiders
39. Hyperskill pricing and IDE plugin: https://hyperskill.org/pricing and https://blog.jetbrains.com/education/2025/12/09/hyperskill-gets-its-own-plugin-inside-jetbrains-ides
40. CS50 AI tutor notes: https://cs50.harvard.edu/x/2025/notes/ai/ and https://cs50.harvard.edu/ai/faqs
41. Brilliant pricing and course format: https://brilliant.org/subscribe and https://brilliant.org/help/courses-and-curriculum/what-subjects-does-brilliant-teach
42. CodeSignal Learn Assessments and pricing: https://codesignal.com/learn-assessments and https://codesignal.com/pricing
43. Codédex pricing and updates: https://www.codedex.io/pricing and https://www.codedex.io/blog/codedex-update-q4-2025
44. DataCamp certifications and Optima acquisition: https://www.datacamp.com/pricing and https://www.datacamp.com/blog/datacamp-has-acquired-optima
45. LeetCode: https://leetcode.com/explore/ and https://leetcode.com/subscribe/
46. Mimo pricing: https://mimo.org/pricing
47. Replit pricing and Learn: https://replit.com/pricing and https://replit.com/blog/replit-learn
48. Python Tutor impact: https://today.ucsd.edu/story/a-uc-san-diego-tool-teaching-code-to-25-million-is-even-more-critical-in-age-of-ai
49. Hyperskill teaching approach and Educative learner platform: https://hyperskill.org/how-we-teach and https://www.educative.io/individual-learner

### Internal Codefield evidence

- Current capability status: `docs/capability-matrix.md`.
- Trace language status and goldens: `docs/trace2-language-coverage.md`.
- Learn routes and catalog: `docs/learn-hub.md`.
- Practice loop: `docs/practice-loop.md`.
- Execution and value-change contracts: `docs/value-changes.md`, `docs/run-contract.md`, `docs/code-visualization-skill.md`.
- Learning technique sources already used by Learning Lab: `app/learning-lab-data.js`.
- Prior market scan and backlog: `docs/market-research-next-version.md`.
- Current delivery cards and gaps: `docs/unified-app-tasklist.md`, `docs/acceptance-matrix.md`.
