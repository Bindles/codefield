# Free and Pro entitlements (PA01)

Card: **PA01 · Define free and Pro entitlements.** A matrix maps every gated
feature to free or Pro and names the check that enforces it.

Status: matrix defined on 14 December 2026. No billing code exists and no one
is charged. The price is a hypothesis, not a decision.

## Run it

```bash
node tools/entitlement-check.mjs
node --test tests/entitlements.test.js
```

The checker reads `docs/WORKSPACE-KANBAN.md`, compares every card reference,
and fails when a feature has no plan, no gate, no check or no card.

## The matrix

| Feature | Plan | Gate | Proof |
| --- | --- | --- | --- |
| Playground editor, live values and local run | Free | `app/app.js` | `docs/critical-journey.md` |
| Local Files library, versions and export | Free | `app/workspace-library.js` | `docs/concurrent-saves.md` |
| Practice catalog and published examples | Free | `app/problems-v2.html` | `docs/critical-journey.md` |
| Book import and local study guidance | Free | `app/book-studio.js` | `docs/WORKSPACE-READINESS.md` |
| AI Studio with your own key | Free | `app/ai-client.js` | `docs/trust-boundaries.md` |
| Optional account sync for drafts | Free | `app/account-sync.js` | `docs/account-sync.md` |
| Share a read-only snapshot link | Free | card HV02 | `docs/share-snapshot.md` |
| First two modules of every track | Free | card PA04 | PA04 acceptance |
| Embeddable snapshot for authors | Pro | card HV03 | HV03 acceptance |
| Full Visual Career Track | Pro | card PA04 | PA04 acceptance |
| Interactive visual checkpoint | Pro | card PA05 | PA05 acceptance |
| Hosted Socratic mentor | Pro | card PA06 | PA06 acceptance |
| Completion certificate | Pro | card PA07 | PA07 acceptance |
| Cloud sync for track progress | Pro | card PA08 | PA08 acceptance |

Fourteen features: eight free, six Pro. Every Pro feature points at a card
because the paid capability does not exist yet. The checker rejects a Pro
feature that points at existing code.

## Rules

1. **The visualizer is never gated.** The Playground, the local run and the
   share link stay free, offline and account-free. The checker fails if
   `playground` or `share-snapshot` stops being free.
2. **The free preview is per track.** A learner gets the first two modules of
   every track, not the first two modules of the site.
3. **Local-first always wins.** A free user keeps every local file. Pro adds
   hosted services and full tracks; it never takes away local work.
4. **A paid claim needs a tested check.** No Pro badge appears before its card
   passes. `docs/WORKSPACE-KANBAN.md` is the source of truth for the state.
5. **No price is final.** `PRICING.status` must stay `hypothesis` until PA02
   and the security review in SEC04 are done.

## Pricing hypothesis

The sub-spec names **$19 per month** or **$149 per year**. That is recorded in
`app/entitlements.js` as `PRICING` with `status: 'hypothesis'`. It is not shown
to a learner and no checkout exists.

Why it stays a hypothesis:

- No one has paid. There is no conversion data.
- Track 1 does not exist yet; PA03 has not chosen it.
- Tax, refunds and support cost are unknown. PA02 owns them.
- The free tier is generous on purpose. The paid value is the structured
  track, the visual checkpoints and the hosted mentor, not the editor.

## Dependencies that keep Pro features closed

| Pro feature | Waits for |
| --- | --- |
| Embed (HV03) | HV02 share links |
| Visual checkpoint (PA05) | VIS01 step events, RUN07 execution routes |
| Hosted mentor (PA06) | AI01 consent, AI02 provider choice, PA02 checkout |
| Certificate (PA07) | PA02 checkout, PA04 modules |
| Cloud sync (PA08) | SY03 sync decision, SY04 transfer, PA02 |
| Full track (PA04) | PA03 track choice, PA01 matrix |

## What this card does not do

- No Stripe, no webhook, no invoice, no subscription state. PA02 owns those.
- No account requirement. Free work never needs a login.
- No change to the existing book access-code check.
- No UI. A later card wires `can(plan, feature)` into the surfaces.

## Open decisions for the owner

1. Is the free preview two modules per track, or two modules per account?
   This document says per track.
2. Does a Pro lapse keep certificates and completed track history? The
   recommendation is yes: never take away a completed record.
3. Is the hosted mentor metered by message or by day? PA06 needs the answer.
4. Should authors pay for embeds, or should embeds be a free growth tool with a
   Pro analytics add-on? EC02 owns the embed kit.

## Evidence

- `app/entitlements.js` — plans, pricing hypothesis, features, `can`,
  `featuresFor`, `assertMatrix`.
- `tools/entitlement-check.mjs` — matrix check against the kanban and files.
- `tests/entitlements.test.js` — 11 tests, including broken-matrix rejection.
