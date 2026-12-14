# Codefield product spec — live visual hot-reload and structured paths

Woven into the plan on 14 December 2026 from the owner's sub-spec. This page
says what the product is, what the sub-spec adds, and which card owns each gap.
[WORKSPACE-KANBAN.md](WORKSPACE-KANBAN.md) remains the source of truth for work
state. This page is the reason behind the cards.

## What the build has today

These facts come from the current checkout, not from a pitch.

| Area | State |
| --- | --- |
| Languages | 11: Ruby, JavaScript, Rust, C, C++, Python, C#, Java, Crystal, Go, Elixir. No TypeScript and no SQL. |
| Execution | Python (Pyodide), Ruby (ruby.wasm) and JavaScript run in the browser. Rust, C, C++ and Go try a local toolchain, C#, Java and Crystal use a hosted compiler, and Elixir is export-only (docs/runtime-registry.md). |
| Hot reload | Live preview exists. Measured step times are 385–817 ms (docs/critical-journey.md), not under 50 ms. |
| Trace | Recorded steps and value changes work for Ruby and JavaScript (WORKSPACE-READINESS EXP-02). |
| Startup | Cold p50 223 ms, warm p50 155 ms on an i7-12700KF (docs/startup-baseline.md). |
| Files | Local library, import/export, versions, trash, batch select and move with undo, and a version line diff (FS11 and FS12, in review). The Files workspace merges a concurrent write and keeps both revisions; other callers still use the strict save (docs/concurrent-saves.md). |
| Server | `server.js` and the Start Codefield scripts form the local companion. Accounts and sync are optional and hosted (docs/account-sync.md). |
| Sharing | A read-only snapshot link ships in HV02 (done). The iframe embed ships in HV03 (in review). |
| Money | No billing and no certificates. An entitlement matrix defines free and Pro in `app/entitlements.js` (PA01, in review); `book-entitlement.js` only checks a supplied access code for Books. |

## Spec deltas

| Sub-spec item | Today | Card |
| --- | --- | --- |
| Under-50 ms live re-run | 385–817 ms per step | HV01 |
| Shareable read-only visual snapshot | Shipped in HV02 (done) | HV02 |
| Embeddable iframe snippet | Shipped in HV03, in review | HV03 |
| SQL (SQLite WASM) | Missing | HV04 |
| TypeScript | Missing | HV05 |
| Local companion streams trace diffs for Go and Rust | Local compiler route exists, no trace stream | HV07, RUN05 |
| Memory and reference graph, Rust ownership | Value changes only, no pointer or borrow view | HV06 |
| Structured visual track, 15–20 modules | Learning paths exist without visual assertions | PA03, PA04 |
| Flagship track study | UX01 is blocked until five learners can be observed | PA03 |
| Visual assertion engine | Missing | PA05 |
| Stripe, accounts, sync, certificates | Sync exists; billing and certificates do not | PA01, PA02, PA07, PA08 |
| Hosted Socratic mentor without user keys | BYOK and local guidance only | PA06 |
| Remaining tracks and embeds | Missing | EC01, EC02 |

## Phase map

**Phase 1 — visual hot-reload core (free growth).** HV01 owns the latency
target, HV02 and HV03 own sharing, HV06 owns the memory and ownership view,
HV07 owns the companion trace stream, RUN05 owns the runtime registry and RUN02
owns one run owner per surface. The target is a measurement, not a slogan: do
not publish "under 50 ms" until HV01 records it.

**Phase 2 — paid paths.** PA01 defines what is free and what is paid before any
checkout code. PA03 picks the flagship track with five learners. PA04 authors
it. PA05 makes visual checkpoints real. PA02 adds money only after the
entitlement matrix and the SEC04 data review exist.

**Phase 3 — ecosystem.** EC01 adds the next two tracks. EC02 packages embeds
for authors. Both wait for the free surface to be shareable and stable first.

## Commercial guardrails

- Pricing in the sub-spec ($19 per month, $149 per year) is a hypothesis. No
  price goes live before PA01, PA02 and the security cards pass.
- The free playground stays usable offline and without an account. The
  visualizer is the acquisition surface; do not gate it.
- BYOK keys stay in the browser and out of logs and exports (SEC01).
- Every paid claim needs a tested check. G05 still owns public claim review.
- Keep a manual invoice path for the first paying learners. It removes tax and
  refund work from the critical path.

## Open decisions for the owner

1. **Flagship track.** Visual data structures and algorithms, or visual systems
   and memory in Rust and Go. PA03 settles it with five learners.
2. **Trace schema.** Reuse the RUN01 run journal ids, or define a separate step
   stream. VIS01 owns the answer; a second format doubles the test surface.
3. **Worker protocol.** One message shape for every language, or one adapter
   per language. RUN05 records the provider facts that decide it.
4. **SQL and TypeScript timing.** They are P1 and wait for RUN05. Adding two
   languages before the registry is tested would weaken every availability
   claim.

## Non-goals for the next 90 days

- Charging money before the entitlement matrix and the checkout test exist.
- Adding a language before the runtime registry names its provider and fallback.
- A hosted mentor before the AI consent and quota cards.
- Embeds before share links.
- Rewriting the editor. The current editor passes the critical journey; the
  work is in run ownership, trace and storage.

## Risks

- The 50 ms target needs a warm runtime and an incremental trace. Current runs
  start a worker per run. HV01 must measure before the plan promises it.
- Eleven languages times a full memory graph is a large surface. VIS01 scopes
  which steps are recorded before HV01 paints them.
- Payments add tax, refunds and support work. PA02 stays in test mode until the
  guardrails above pass.
- The free tier and the paid tier share one storage format. PA08 must not fork
  it.
