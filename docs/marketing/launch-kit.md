# Codefield launch kit

This is the copy layer for the public launch. It keeps one voice across the README, the blog, the app, and social posts.

## The one line

**See your code think.**

## Boilerplate

**Codefield** is a local-first coding workspace for learning, experimenting, and practicing problems. It keeps the program visible: live values beside the code, a run atlas built from real trace steps, method previews at the cursor, and guided practice in 11 languages. The core works in the browser without an account. The optional Node server adds live imports, local model connections, and documentation proxying. An optional email link syncs Playground drafts and named versions; the browser saves locally first, and Supabase row-level security keeps each account's rows private.

**Live:** <https://codefield.freebuff.site/app/>  
**Blog:** <https://codefield.freebuff.site/app/blog>  
**Source:** <https://github.com/bindlez/codefield-learning>

## Who it is for

- **Self-taught developers** who can run code but want to see why it behaves the way it does.
- **CS students** who need one place to read, run, trace, and practice.
- **LeetCode and Rustlings learners** who want their working environment beside the exercises.
- **Teachers and study groups** who want a local, inspectable workspace instead of a black-box judge.

## Message house

### The problem

Most tools show the output after the interesting part is gone. A bug can live in a value change that no one saw.

### The promise

Codefield keeps the program in view while you write, run, and practice.

### The proof

- One editor across Playground, Learn, Practice, Books, and the LeetCode panel.
- A canonical trace that drives the live result, the Run Atlas, and the full scene.
- Method completion that stays on the receiver you are browsing.
- A Program Board that runs a pure value pipeline and explains each step.
- 11 languages, 12 guided paths, hundreds of tutorials, and a local recall system.
- Optional email-link sync for Playground drafts and named versions; local saves come first, and no account server is required.
- Learn first paint within a 1,000 ms budget at desktop and phone widths.
- Explore keeps value history and the method preview beside the code from 900 px up.
- Compiler status and inline editor error lines show what the tool did and where it failed.
- A smaller lazy boot: nav, Files, editor tools and the method modal load on first use, with a desktop/full CSS split; the final-build cold-load budget passes all six measures at 161.4 KiB transfer and 28 requests.
- A free offline coach and optional hosted models.
- The Codefield 2.0 learning loop: a concept graph and evidence ledger, prediction before run, Today next actions, Recall Deck v2 cards with source links, trace disclosure, a four-level hint ladder and a local learning report.
- Open Learning Pack v2 with three validated packs: `learning-loop-v2`, BookBot and Fix-It Pack. The CLI runs expected-output trace fixtures.

### The boundary

The core is local, but browser workers are not a security sandbox. Remote compilers and hosted models are opt-in. Some docs need the local server. Codefield is alpha software.

## Short descriptions

### 25 words

Codefield is a local-first coding workspace that shows the values, the run path, and the method you are choosing — while you learn and practice in 11 languages.

### 50 words

Codefield is a coding workspace for learning and practice. It keeps the program visible with live values, a run atlas built from real trace steps, method previews at the cursor, and guided lessons in 11 languages. The core works in the browser without an account.

### 100 words

Codefield is a local-first coding workspace for people who want to understand code, not only run it. The editor shows live values beside the source, opens the method you are inspecting, and turns a recorded run into a step-by-step atlas. Learn connects authored paths, practice problems, recall cards, and a free offline coach. The core works in the browser without an account; the optional Node server adds local imports, documentation proxying, and model connections. It is alpha software with an honest boundary: observed results and guesses are labeled, and remote execution is opt-in.

## Taglines

- See your code think.
- Don't just run it. Watch it.
- Your code, on the record.
- The run is part of the lesson.
- Keep the program in view.
- From “it works” to “I see why.”

Use **See your code think.** as the primary lockup. The others are campaign lines.

## Launch blog

Title: **See your code think: the Codefield launch story**

Dek: *Most tools tell you what your program printed. Codefield shows how it got there: the values, the path, and the method you are about to use — while the code is still under your hands.*

The published post lives at `/app/blog`. The source is `app/blog.html`. Its article covers the problem, the three design principles, the canonical trace, receiver-first method browsing, the cockpit pass, the 12 December pass, the honest limits, and the next work. The 13 December update covers the final account path: one email link, a local-first queue, one Supabase table, row-level security, and no account server. It also covers Learn first paint, the Program Board, and compact errors. The 15 December update covers Explore value and method panels, compiler status and inline error lines, the shared run lifecycle in Voice, Learn and Practice, lighter lazy startup with the CSS split and a final-build cold-load budget pass, and the collapsible Practice statement column. The 18 December 2.0 update covers the concept graph and evidence ledger, prediction before run, Today next actions, Recall Deck v2 cards, trace disclosure, the hint ladder, the learning report, and Open Learning Pack v2 with the BookBot and Fix-It packs, plus the honest gaps that remain.

## Social copy

### X / Twitter

> Codefield is live.
>
> A local-first coding workspace that keeps the program visible: live values, a run atlas from real trace steps, and method previews at the cursor.
>
> 11 languages. 12 guided paths. A free offline coach.
>
> See your code think → https://codefield.freebuff.site/app/

### LinkedIn

> I built Codefield for the moment after the code runs.
>
> Output tells you what happened. It rarely shows why. Codefield keeps the program in view: values beside the source, a trace you can step through, and a method explorer that stays on the receiver you are actually browsing.
>
> The core is local-first and works in the browser without an account. Learn includes 12 paths and hundreds of tutorials; Practice brings LeetCode-style problems into the same editor; the free coach works without a model.
>
> It is alpha, and the limits are stated in the product. If you learn by running code, try it: https://codefield.freebuff.site/app/

### Show HN

**Title:** Show HN: Codefield – a coding workspace that keeps the run visible

**Body:**

> I built Codefield because most coding tools show the output and hide the journey. The editor keeps live values beside the source, records real execution steps, and turns the selected step into a readable scene. The same trace drives the live result.
>
> It is local-first: Ruby, JavaScript, and Python run in browser workers; the core needs no account. Compiled languages can use a local toolchain or an opt-in remote service. The method explorer is receiver-first, so typing `word.ch` keeps `chars` on the String list instead of jumping to the Array result.
>
> The public app is static, hosted with a small Worker for caching and canonical redirects. Source and build notes are linked from the page. I would value feedback on the trace model, the learning flow, and mobile accessibility.

### Reddit (r/learnprogramming)

> **I built a local-first workspace that shows values while you learn**
>
> Output-only practice makes it hard to see where a mental model went wrong. Codefield keeps the program visible: live values, a recorded run you can step through, and a method explorer that explains the method at the cursor.
>
> It has a Playground, guided paths, LeetCode-style practice, a free offline coach, and a browser extension for LeetCode. Ruby, JavaScript, and Python run locally; compiled languages can use a local toolchain or opt-in remote compilers.
>
> It is alpha. I am especially interested in feedback from beginners: does the run atlas help you find the moment a value changes? If you try it, the link is in the first comment per the subreddit rules.

### Product Hunt

**Tagline:** See your code think.

**Description:** A local-first coding workspace that shows live values, a step-by-step run atlas, method previews, and guided practice in 11 languages. Start without an account.

### Email / newsletter

**Subject:** See your code think

> Codefield is a coding workspace for the part after “it works.”
>
> It keeps live values beside your source, records real execution steps, and lets you step through the run in one view. The method explorer stays with the receiver you are browsing, so `word.chars` explains String#chars even though the result is an Array.
>
> The core is local-first and free to try: 11 languages, 12 paths, LeetCode-style practice, and an offline coach.
>
> Open the cockpit → https://codefield.freebuff.site/app/

## Demo script

Use this for a 60–90 second screen recording.

1. Open the Playground with the starter code.
2. Type `word.ch` and pause. The completion list and the method explorer show `chars`; the path chip shows the Array result.
3. Accept `chars`. The live result shows `["h","e","l","l","o"]`; the Run Atlas moves to the same beat and shows `word = "hello"`.
4. Step back one beat. The value and line update together.
5. Open Learn. Show one path and one runnable checkpoint.
6. Open the blog and close on the line: **See your code think.**

## SEO

- **Title:** Codefield — See your code think.
- **Description:** Codefield is a local-first coding workspace that shows how a program moves: live values, a run atlas, method previews, and guided practice in 11 languages.
- **Canonical:** `https://codefield.freebuff.site/app/`
- **Blog canonical:** `https://codefield.freebuff.site/app/blog`
- **OG image:** `https://codefield.freebuff.site/app/og-codefield.png`
- **Primary terms:** coding workspace, learn programming, code visualization, run trace, method explorer, local-first coding practice, LeetCode practice, Rustlings.
- **Crawl files:** `/robots.txt` and `/sitemap.xml` are served by the site Worker.

## Assets

- `app/og-codefield.png` — 1000×900 social and blog image.
- `app/ui-history/2026-12-12/playground.png` — current cockpit capture.
- `app/ui-history/2026-12-12/learn.png` — learning surface capture.
- `app/ui-history/2026-12-12/practice.png` — practice capture.
- `app/ui-history/2026-12-12/delivery-board.png` — current delivery board capture.

## Launch checklist

- [x] README points to the live app, blog, creation process, and launch kit.
- [x] Blog is published and linked from the Playground.
- [x] Canonical, description, Open Graph, Twitter, and JSON-LD on the home page and blog.
- [x] `/robots.txt`, `/sitemap.xml`, preview `noindex`, and canonical redirects.
- [x] One-year immutable caching for content-hashed route assets.
- [x] UI history gallery lazy-loads its captures.
- [ ] Post the launch thread and collect feedback.
- [ ] Review mobile and screen-reader feedback before the next release.

## Measurement

The site does not ship an analytics script. Use the host's request metrics and the channel's own link reports. Keep the first launch focused on qualitative feedback: whether the run atlas makes a value change easier to find, and whether the method explorer helps a learner choose the right method.

Do not claim a speed-up, a learner outcome, or a growth number without a real measurement.
