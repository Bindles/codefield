# Surface map (U01)

Generated from `tools/surface-catalog.js`. Do not edit this page by hand.
Change the catalog, then run `node tools/surface-map-check.mjs --write`.

Every HTML route in `app/` has one record: its job, main action, owner, and state.

## Rules

- A core learner job has one canonical route. Other URLs for the same job are aliases and redirect to it.
- A lab is an exploratory tool, not a core learner job.
- A utility page is opened from another surface. It is not a destination.
- An internal page is for delivery, history, demos, or launch material. It is not learner work.
- The primary rail links only to canonical routes.
- No navigation link points to an alias or to a route missing from this map.
- Add a record here before adding a new HTML route. Then run the check.

## Summary

| State | Count | Meaning |
| --- | ---: | --- |
| canonical | 19 | One route for a core learner job. |
| alias | 4 | Old URL that redirects to the canonical route for the same job. |
| lab | 7 | Exploratory or experimental tool. Not a core learner job. |
| utility | 7 | Support page opened from another surface. |
| internal | 6 | Delivery, history, demo, or launch page. Not learner work. |

**Total:** 43 routes. 19 canonical, 4 alias, 7 lab, 7 utility, 6 internal.

## Canonical (19)

| Route | Name | Job | Main action | Owner | Navigation | Note |
| --- | --- | --- | --- | --- | --- | --- |
| `book-studio.html` | Book Studio | Import books and study their code labs. | Import or open a book. | learning | More · Books | — |
| `bug-hunt.html` | Bug Hunt | Fix broken code and name the root cause. | Open a broken program and fix it. | learning | More · Learn · Bug Hunt | Dedicated track; shares the Learn group (C01). |
| `content-pack-maker.html` | Content Pack Maker | Build and validate content packs with lessons and paths. | Paste or import a pack and validate it. | content | More · Practice · Content Pack Maker | — |
| `index.html` | Playground | Write and run code with live values, Atlas, and method help. | Edit code and run it. | workspace | Primary · Playground | — |
| `language-reference.html` | Language reference | Read official docs beside a runnable editor. | Choose a language or topic and try an example. | learning | More · Reference · Language reference | — |
| `learn.html` | Learn | Follow guided lessons with runnable examples and checkpoints. | Open a lesson and run its checkpoint. | learning | Primary · Learn; More · Learn · The Forge Line | — |
| `learning-lab.html` | Learning Lab | Study how attention, memory, and practice work. | Start the Learning Lab course. | learning | More · Learn · Learning Lab | Study-skills course; shares the Learn group (C01). |
| `learning-paths.html` | Problem paths | Browse skill paths and their linked lessons. | Choose a path. | learning | — | Overlaps Skills explorer and Practice discovery (C01, C02). |
| `original-track.html` | Original challenges | Work through 27 Codefield original challenges. | Choose a challenge. | learning | More · Learn · Original challenges | Original lesson bank; shares the Learn group (C01). |
| `problem-maker.html` | Problem Maker | Write custom practice problems with examples. | Create or import a problem. | practice | More · Practice · Problem Maker | — |
| `problem-trails.html` | Problem trails | Follow a technique trail and play short rounds. | Pick a trail and start a round. | practice | Primary · Programs | Primary rail calls this Programs; overlaps Practice (C02). |
| `problems-v2.html` | Practice | Solve practice problems and check public examples. | Open a problem and run examples. | practice | Primary · Practice | — |
| `projects.html` | Files | Edit, search, and version local project files. | Open or import a file. | workspace | More · Practice · Files | File name is projects.html; the UI label is Files. |
| `ruby-trail.html` | Ruby Trail | Learn Ruby through guided lessons, reference, and a notebook. | Start a Ruby lesson. | learning | More · Learn · Ruby Trail | Dedicated track; shares the Learn group (C01). |
| `rustlings.html` | Rustlings, rebuilt | Learn Rust by repairing failing Rustlings exercises. | Run an exercise and fix it. | learning | More · Learn · Rustlings, compared | Dedicated track; shares the Learn group (C01). |
| `scene-lab.html` | Scene Lab | Attach scripts to scene objects and replay their state. | Attach a script or open the demo scene. | visual | Primary · Scene Lab | Primary rail entry; overlaps Script Board (C03). |
| `script-board.html` | Script Board | Attach behaviours to scene values and watch a live board. | Attach a script or restore the sample. | visual | Primary · Board | Primary rail calls this Board; overlaps Scene Lab (C03). |
| `skill-explorer.html` | Skills explorer | Explore techniques and see related practice progress. | Pick a skill and open a problem. | practice | — | Linked from Programs pages; overlaps Problem paths (C02). |
| `voice.html` | Voice workspace | Edit and run code with spoken or typed commands. | Speak or type a command. | assistant | More · Voice | — |

## Alias (4)

| Route | Name | Redirects to | Job | Main action | Owner | Navigation | Note |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `beginner.html` | Learn (old URL) | `learn.html` | Follow guided lessons with runnable examples and checkpoints. | Open Learn. | learning | — | — |
| `first-problem.html` | Learn (old URL) | `learn.html` | Follow guided lessons with runnable examples and checkpoints. | Open Learn. | learning | — | — |
| `learn-v2.html` | Learn (old URL) | `learn.html` | Follow guided lessons with runnable examples and checkpoints. | Open Learn. | learning | — | — |
| `practice.html` | Practice (old URL) | `problems-v2.html` | Solve practice problems and check public examples. | Open Practice. | practice | — | — |

## Lab (7)

| Route | Name | Job | Main action | Owner | Navigation | Note |
| --- | --- | --- | --- | --- | --- | --- |
| `algorithm.html` | Algorithm Studio | Convert a structured plan across supported languages. | Write or paste a plan and pick a target language. | visual | More · Build · Algorithm Studio | Portable subset only; not a general translator. |
| `documentation-lab.html` | Documentation lab | Read references and keep a personal list of useful links. | Open a reference and save links. | reference | — | Not in main navigation; opened from language tools. |
| `iron-engine/index.html` | Iron × Codefield live compiler | Show the Iron UP live compiler and development journal. | Try a live compiler example and inspect its output. | visual | — | Iron experiment page; not in the shared navigation. |
| `program-board.html` | Program Board | Pipeline pure scripts into one value and copy pseudocode. | Attach scripts to a source value. | visual | More · Program Board | Overlaps the visual labs (C03). |
| `scene-project.html` | Scene Project | Map a local project, inspect callers, and write tasks. | Open a folder or the example project. | visual | More · Build · Scene project | Build menu link; not in the main route catalog. |
| `visualization.html` | Visual Studio | Connect blocks and watch generated code. | Build a block program or open an example. | visual | More · Build · Visual Studio | Overlaps Algorithm Studio and the visual labs (C03). |
| `web-lab.html` | Web Lab | Build and preview a Rails or Sinatra app in the browser. | Edit an app file and run Preview. | visual | More · Web Lab | Overlaps the visual labs (C03). |

## Utility (7)

| Route | Name | Job | Main action | Owner | Navigation | Note |
| --- | --- | --- | --- | --- | --- | --- |
| `blog.html` | Launch story | Read the public launch story. | Read the story. | meta | — | — |
| `doc-window.html` | Method documentation | Read method documentation in a separate window. | Read the page or open the original. | reference | — | Opened from the editor and method explorer. |
| `floating.html` | Second display | Mirror code and result on a second display. | Pair a second display. | workspace | — | — |
| `how.html` | How it works | Read how the Codefield 2.0 learning loop works. | Read how it works. | meta | More · Reference · How it works | — |
| `offline.html` | Offline playground | Edit and run JavaScript without a network. | Open the offline editor. | workspace | More · Reference · Offline playground | Fallback surface; linked from Playground and Reference. |
| `snapshot.html` | Codefield snapshot | View a read-only shared snapshot or embed. | Open the copy in Playground. | workspace | — | — |
| `voice-guide.html` | Voice integration | Read how external voice clients use the core command interface. | Read the integration guide. | assistant | — | Opened from the Voice workspace. |

## Internal (6)

| Route | Name | Job | Main action | Owner | Navigation | Note |
| --- | --- | --- | --- | --- | --- | --- |
| `bootdev-roadmap.html` | Boot.dev Path roadmap | Track the Boot.dev Path, its shipped lessons, and its quality gates. | Open the bootdev-roadmap.html file in a browser. | learning | — | Offline board built by tools/bootdev-roadmap.mjs; no route entry. |
| `delivery-board.html` | Delivery Pulse | Track weighted delivery status and open project cards. | Review the delivery board. | project | More · Reference · Delivery board | Project status page, not learner work. |
| `demo.html` | Phase One demo | Play the recorded Phase One walkthrough. | Play the demo. | project | More · Reference · Phase One demo | Walkthrough for the Phase One launch. |
| `project-map.html` | Project Map | Map project areas, cards, and proof from delivery data. | Inspect the delivery project map. | project | — | Delivery map, not the code project map (scene-project.html). |
| `roadmap/index.html` | Delivery Kanban | Browse the generated workspace delivery Kanban. | Open a card or filter the board. | project | — | Generated view of docs/WORKSPACE-KANBAN.md; companion to delivery-board.html. |
| `ui-history.html` | UI history | Browse captures of the changing workspace UI. | Browse the UI history. | project | More · Reference · UI history | — |

## Navigation exposure

These non-canonical routes have links in the shared navigation today. This map does not move them. Cards C01 to C03 decide their home.

| Route | State | Navigation link |
| --- | --- | --- |
| `algorithm.html` | lab | More · Build · Algorithm Studio |
| `delivery-board.html` | internal | More · Reference · Delivery board |
| `demo.html` | internal | More · Reference · Phase One demo |
| `how.html` | utility | More · Reference · How it works |
| `offline.html` | utility | More · Reference · Offline playground |
| `program-board.html` | lab | More · Program Board |
| `scene-project.html` | lab | More · Build · Scene project |
| `ui-history.html` | internal | More · Reference · UI history |
| `visualization.html` | lab | More · Build · Visual Studio |
| `web-lab.html` | lab | More · Web Lab |

## Route build

`tools/route-catalog.js` lists 30 routes for the main route build. These map routes are not in that catalog: `beginner.html`, `bootdev-roadmap.html`, `doc-window.html`, `first-problem.html`, `iron-engine/index.html`, `learn-v2.html`, `offline.html`, `practice.html`, `roadmap/index.html`, `scene-lab.html`, `scene-project.html`, `snapshot.html`, `voice-guide.html`.
