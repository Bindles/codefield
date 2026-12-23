# Learning market scan and next-version ideas

**Date:** 2 December 2026  
**Scope:** public product pages, documentation and feature pages for contemporary coding-learning products. This is a product-mechanic scan, not a pricing or market-size report. Product pages are marketing surfaces, so claims below are labelled as “the product presents” unless Codefield can inspect the behaviour locally.

## What is already strong in Codefield

Codefield’s differentiator is not a bigger catalogue. It is the loop:

1. Write in a real editor.
2. Run the code.
3. See the values and trace.
4. Read the concept.
5. Practice the matching problem.
6. Plan a deliberate study ritual with the Study Board.

The market scan looked for mechanics that strengthen that loop without turning Codefield into a clone of a subscription course platform or a generic flashcard app.

## Products worth watching

| Product | Mechanic worth taking | What is distinctive |
| --- | --- | --- |
| **Boot.dev** | Spaced repetition, three challenge types (write code, fix a bug, mock interview), quizzes, Socratic AI tutor | The practice library is personalized from completed courses, recent topics, struggle and elapsed time. The product presents review as the centre of the loop rather than an afterthought. |
| **Codecademy** | Personalized practice packs, post-quiz review, daily flashcards, AI learning assistant | Practice is surfaced at the top of a path when the algorithm thinks the learner is about to forget. Quizzes have answer explanations and a review pass. |
| **Scrimba** | Interactive “scrim” where the learner pauses a walkthrough and edits the instructor’s code; Explain uses the current lesson, code and transcript | The gap between watching and doing is removed. The code is live text, not pixels. |
| **Exercism** | Automated analysis on submitted solutions plus free human mentoring | Feedback is on the learner’s actual code and is separated into immediate automated feedback and slower human feedback. |
| **Codewars** | Kata, test-driven solving, community solutions after solving, ranks and honour | Social proof is attached to the exercise, not just to a course completion. You can learn from alternative solutions after attempting your own. |
| **Algo Mind** | Step-by-step algorithm visual walkthroughs, code puzzles, reorder-the-steps and true/false checks, interview-date countdown | It trains recognition and recall separately: watch the pattern run, then rebuild it from a blank editor. |
| **Preppable** | Adaptive practice mode, weak-topic levels, readiness estimate for a target role | The learner sees what is weak, what to learn next, and whether they are ready, instead of only a completion percentage. |
| **OphyAI** | Mock coding interviews with a voice AI interviewer, scorecards, “worth a retry” queue | A revealed solution creates a deliberate revisit queue instead of pretending the problem is mastered. |
| **Codédex** | Character/XP layer, guided paths, projects, community builds | Motivation is integrated into a whimsical identity; projects end in something shareable. |
| **Coddy** | Streaks, leagues, quests, “Bugsy” points at the line to inspect without giving the answer | The hint is spatial and diagnostic: it directs attention instead of supplying code. |
| **start.dev** | Real project courses, in-workspace AI grounded in files/tests/output, leaderboards | The AI is positioned beside the work and can see the failing test; the course ends in a working artifact. |

## The pattern that matters most

Almost every serious product has moved from **content delivery** to **retrieval plus feedback**:

- Boot.dev and Codecademy schedule review.
- Scrimba puts editing inside the explanation.
- Exercism comments on the learner’s solution.
- Codewars exposes alternatives after the attempt.
- Preppable and OphyAI turn performance into a readiness signal and a retry queue.

For Codefield, the highest-leverage move is not another lesson format. It is to make the learner’s own quiz answers and checkpoints feed a memory loop, then let that loop follow them from Learn into paths and practice.

## Shipped in this pass: Recall Deck

### What it does

- Harvests every quiz already authored in Codefield lessons and tutorials.
- Adds a compact **Memory Loop** bar to Learn and Learning Paths.
- Captures a quiz answer immediately, even before a lesson is completed.
- Schedules a due review using a small, inspectable SM-2-inspired model:
  - **Again:** 10 minutes, reset repetitions and record a lapse.
  - **Hard:** 1 day first, then a gentle multiplier.
  - **Good:** 2 days first, then the current ease factor.
  - **Easy:** 4 days first, then a larger multiplier.
- Uses a four-button self-rating after the answer is revealed. A missed card can only be sent back with **Again**; it cannot be marked Easy.
- Shows the explanation, a source-lesson link, and an optional one-line “explain the why” note.
- Shows a seven-day recall pulse and today’s review count.
- Puts cards from the current lesson or path concept first in a new queue, while still ranking missed cards above everything else.
- Surfaces the next lesson or next problem when the memory loop is clear.
- Keeps everything in `localStorage`; no account, network call, model call or telemetry.

### Where it lives

- **Learn:** between the lesson objectives and the Study Board. It acts as a retrieval warm-up before new reading.
- **Learning Paths:** between the path dashboard and the Study Board. It includes the path’s concept lesson plus cards from lessons the learner has already touched, so review follows them into practice.

### Why this adaptation fits Codefield

- The content was already retrieval-shaped. Lessons have quizzes with options, a correct answer and an explanation. No content migration was required.
- The app is local-first. A local scheduler is more honest than a server that implies it knows more than it does.
- The Study Board already asks for **Predict**, **Stress** and **Teach** moves. Recall Deck gives those moves a memory queue to feed.
- The design is quiet. There are no XP counters, fake urgency or loss-aversion mechanics. The reward is a visible reduction in forgetting.

### Known limits

- Card identity is `lessonId::q<sectionIndex>`. Saved quiz state now stores a short prompt fingerprint: `reconcileRecallCards` moves a legacy index card to the card whose fingerprint matches when sections move, stamps legacy cards without a fingerprint in place, and detaches a mismatched record instead of showing it against a different prompt (23 December 2026). Cards keep the index id, so a prompt edited in place starts fresh.
- State is per browser profile. Export/import and optional cross-device sync are not implemented.
- The scheduler is deliberately simpler than Anki/FSRS and has not been calibrated against real Codefield retention data.
- Checkpoint results, bug-hunt outcomes and failed practice cases now feed the same v2 ledger. Wrong and right code-reading Recall answers on concept cards also record `learning.evidence` with source `recall` in the shared ledger (23 December 2026), so Today and the review deck can show the weak concept; evidence ids include the card id, result and attempt so repeats dedupe and a later correct answer still records.
- The path deck is seeded from the path’s concept lesson and already-touched lessons; it is not a separate path-only curriculum.

## Shipped in this pass: the learning loop and official-docs reference

### Bug Hunt

- Five packs cover JavaScript, Python and Ruby. Each starts with plausible broken code, three or four real cases, hints, a reference fix and a diagnosis field.
- Cases run in the same local workers as practice. The UI reports the failing input, expected value, actual value and error. `NaN` and `Infinity` are rendered as themselves rather than collapsing to JSON `null`.
- Diagnosis matching names the reference ideas a sentence contains and requires two of them. It deliberately does not claim to judge prose. Passing tests and naming the cause are separate signals, and both reach the ledger.
- Limits: only JavaScript, Python and Ruby are supported. Other languages are omitted rather than simulated. There is no AI diagnosis and no hidden test set.

### One memory ledger

- `codefield.recall.v2` stores quiz evidence plus checkpoint, bug-hunt and failed-test evidence. Open cards keep the failing case, the cause prompt and a source link; quiz cards remain content-derived.
- The v1 deck key is still read as a fallback and migrated on first load. The existing scheduler and review pulse are unchanged.
- Limits: state is per browser profile. There is no export, sync or cross-device merge, and a changed source prompt can still orphan an open card.

### Next Best Action and Mastery Map

- Both Learn and Learning Paths mount the same loop panel. The recommendation is ordered: due review, weak quiz, unfinished tutorial, path problem. Each one carries a reason and the evidence behind it.
- Stage readiness combines quiz recall, spaced review, checkpoint evidence and problem attempts. Signals with no evidence are unavailable, not zero. Stages with no signals read **Not started**.
- Limits: the weights are a readable heuristic, not a calibrated readiness score. The map is only as good as the local evidence, and it does not grade code quality.

### Trace Walkthrough

- Three lessons (arrays and loops, hash maps, binary search) get a pause-and-edit player over the existing instrumented trace. The player shows selected beats, current variables, a narration line, and a compact code window.
- Editing at a beat runs the normal trace pipeline on the learner's version, so the walkthrough uses the same execution path as the editor.
- Limits: beats are sampled from real steps rather than every step, and only lessons with curated narration appear.

### Solution Compare

- Every built-in problem has two curated approaches with complexity, invariant and code. Imported problems fall back to saved approaches, the current draft and the reference.
- The panel opens after a run or a reveal; it does not appear before an attempt.
- Limits: curated alternatives are authored for the ten built-in problems only. The fallback can be thin when there is no saved second approach.

### Language Reference

- A separate workspace lists official documentation for JavaScript, Python, Ruby, Go, Rust, C++, C#, Java, Crystal, Elixir and C, beside a real Codefield editor.
- The local server fetches only allowlisted official hosts, follows allowlisted redirects, strips scripts, styles, forms, frames and event handlers, and rewrites links through the same reader. Pages are served same-origin in a sandboxed iframe without scripts.
- Clicking a code block loads it into the editor. Each language has at least one curated example; JavaScript, Python and Ruby use local workers, the compiled languages use the playground's remote execution services, and Elixir is marked edit-only.
- Limits: the docs tree is curated, not a crawl of every official page, though in-page links can be followed. JavaScript-heavy documentation loses interactive widgets after sanitising. Static hosting cannot proxy pages and falls back to opening the original in a new tab. The reader is a local convenience, not an offline copy; official documentation belongs to its authors.

## What the build revealed

1. **The content system is the moat.** Typed quizzes made a feature that would normally need a content team possible in one pass.
2. **Retrieval needs a front door.** A hidden review queue is easy to ignore. The compact bar works because it sits exactly where the learner already is and says what is due.
3. **Wrong answers need a different rhythm.** Letting a wrong answer be rated Easy would make the scheduler dishonest, so the UI now enforces the lapse.
4. **“New” and “due” are different jobs.** New cards keep the loop alive; due cards protect what is fading. The bar counts both.
5. **One line of explanation is enough.** The optional note turns a multiple-choice click into a small act of teaching, without becoming an essay box.
6. **The next feature should use the same state.** Bug hunts, checkpoints and practice attempts should eventually feed one memory ledger, not three disconnected progress bars.

## Idea backlog

Effort is relative to Codefield’s current static architecture, not a generic team estimate.

| # | Idea | Why it is worth doing | Effort | Fit |
| --- | --- | --- | --- | --- |
| 1 | **Recall Deck v2: checkpoint and practice cards** | The deck currently remembers quiz facts, not the code the learner actually wrote. A checkpoint result and a failed test case are stronger memory evidence. | Medium | Very high |
| 2 | **Bug Hunt packs** | Boot.dev’s “fix the bug” format is the most under-served practice type. Add a `bugHunt` content section with broken starter code, failing tests and a one-line diagnosis. | Medium | Very high |
| 3 | **Trace Walkthrough** | A Scrimba-style “pause and edit the walkthrough” can reuse Codefield’s trace data. Record code snapshots and narration, let the learner edit at any beat, then restore the instructor state. | High | Very high |
| 4 | **Next Best Action** | Turn the bar’s next link into a transparent recommendation: due review → weak quiz → next unfinished tutorial → next problem. Show the reason. | Medium | Very high |
| 5 | **Mastery Map** | Preppable’s readiness view, but local and evidence-based: quiz outcomes, review consistency, checkpoint passes and problem attempts by stage. | Medium | High |
| 6 | **Explain It Back** | The recall note is a seed. Add a proper Feynman prompt after each checkpoint and show the learner’s own explanation on the next review. | Low | High |
| 7 | **Error-specific hint tree** | Coddy’s “look at this line” and Boot.dev’s Socratic tutor both direct attention. Author 2–3 diagnostic hints per checkpoint instead of one generic hint list. | Medium | High |
| 8 | **Solution Compare** | Codewars’ best mechanic after solving. Show two or three approaches with complexity and the invariant each one protects. | Medium | High |

**Status:** Bug Hunt, Trace Walkthrough, Next Best Action, Mastery Map, Solution Compare and the Language Reference have since shipped. The rows remain for context and for the parts still open (more packs, calibrated readiness, broader docs coverage).
| 9 | **Worth a Retry queue** | OphyAI marks a revealed solution for a later unaided retry. Combine it with Recall Deck so “I peeked” creates a real future action. | Low | High |
| 10 | **Prediction lock** | Before Run, ask for the expected output and store the prediction. Reveal the delta. This makes the existing Predict move enforceable. | Medium | High |
| 11 | **Five-minute drill** | A small opt-in session assembled from due cards, one bug hunt, and one problem already attempted. No streak guilt. | Medium | High |
| 12 | **Code Review Lite** | Exercism-style deterministic feedback on practice code: naming, dead code, repeated work, an obviously quadratic scan where a linear one exists. | High | Medium |
| 13 | **Session receipt export** | Export the Study Board ritual, recall notes and next actions as Markdown/JSON. Makes the local-first promise portable. | Low | High |
| 14 | **Project milestones** | One capstone per path, with a visible artifact and a small rubric. Use start.dev/Codédex as the reference, not a full LMS. | High | Medium |
| 15 | **Interview rehearsal** | Timed think-aloud with a self-scorecard. Use the existing problems and trace; no fake voice interviewer needed for v1. | High | Medium |
| 16 | **Content difficulty dashboard** | Locally show which quiz cards are missed most often and which hints are opened most. Useful for the author, not the learner. | Medium | Medium |
| 17 | **Daily mission** | Opt-in “one card + one small problem” for busy days. Keep it a suggestion, not a streak that punishes rest. | Low | Medium |
| 18 | **Mentor exchange** | Exercism’s human feedback is powerful but needs accounts, identity, moderation and a queue. Keep it out of the local-first v1. | Very high | Low today |
| 19 | **Leaderboards and leagues** | Excellent for some learners; a poor default for a calm, private workspace. If added, make it a separate opt-in room. | Medium | Low |
| 20 | **AI answer vending machine** | The opposite of retrieval. Keep the coach Socratic and grounded in the learner’s code, with explicit “show solution” moments. | Low | Avoid |

## Recommended next release shape

**v0.7 — “Remember, then build”**

1. Ship Recall Deck to real learners and watch whether the bar is understood.
2. Add checkpoint outcomes to the same memory ledger.
3. Implement **Bug Hunt** as the second practice type.
4. Add **Next Best Action** with a reason line, not an opaque score.
5. Export the whole memory ledger as JSON/Markdown.

**v0.8 — “Make it visible”**

1. Mastery Map by path stage.
2. Trace Walkthrough on one strong lesson.
3. Prediction lock in the checkpoint editor.
4. Solution Compare for the ten most-used problems.

## Experiments and measures

All measurement should remain local unless the learner explicitly exports. Proposed local counters:

- **Review return:** did the learner open the deck again within 7 days?
- **Review completion:** started sessions that reach the recap.
- **Miss → next correct:** cards rated Again that are later recalled.
- **Calibration:** how often “Easy” is followed by another Easy versus a miss.
- **Transfer:** lesson completion or problem pass after a recall session.
- **Deck fatigue:** sessions abandoned on the first card.

Stop rule: if the deck is ignored or feels like homework, do not add more gamification. Improve the recommendation, reduce the session to one card, or move the entry point.

## Sources

- Boot.dev, Training Grounds — https://www.boot.dev/training
- Boot.dev — https://www.boot.dev/ and https://www.boot.dev/training
- Boot.dev, Training Grounds launch and review selection — https://www.boot.dev/blog/news/training-grounds-launch
- Codecademy, personalized practice with spaced repetition — https://www.codecademy.com/resources/blog/behind-the-build-smart-practice
- Codecademy, post-quiz review — https://www.codecademy.com/resources/blog/behind-the-build-designing-post-quiz-review
- Scrimba — https://scrimba.com/about
- Exercism — https://exercism.org/
- Codewars, kata concepts — https://docs.codewars.com/concepts/kata
- Codewars, viewing solutions — https://docs.codewars.com/getting-started/solutions
- Algo Mind — https://www.algomind.app/
- Preppable — https://www.preppable.io/
- OphyAI — https://ophyai.com/
- Codédex — https://www.codedex.io/
- Coddy — https://coddy.tech/
- start.dev — https://start.dev/
- SuperMemo and SM-2 background — https://en.wikipedia.org/wiki/SuperMemo
