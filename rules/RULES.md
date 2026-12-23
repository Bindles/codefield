# Rules for Codefield

The spec is README.md, docs/product-spec.md, docs/codefield-2.0-spec.md, docs/unified-app.md, docs/unified-app-tasklist.md and docs/AGENT-WORKFLOW.md.

- Freecode first for work. Freebuff for planning, review and merges.
- Read rules/RULES.md and rules/TASKS.md first. Open ROADMAP.md only when a card ends.
- Do the top unchecked step in rules/TASKS.md, then tick it.
- Tests before commit. Checks: `node --test tests/*.test.js`, `npm test`, `npm run build`.
- One owner per card. If you use the workspace board, claim the card and paths before edits.
- Small commits. Do not redo completed core work or add layout and CSS work.
- Do not claim a language Trace status of ready or a browser check you did not run.
- Do not invent scope. Ask when unsure.
- When a card's acceptance tests pass, tick the card in ROADMAP.md and move the next card's steps into TASKS.md.
