# Progressive practice hints (LC05)

`app/practice-hints.js` gives ten built-in field problems three graduated hints
each. The levels move from the idea to the invariant to a short procedure. They
never replace the learner's code and never paste a solution.

## Covered problems

Each key is the field-problem slug without the `cf-` prefix:

- `reserve-floor`
- `lost-altitude`
- `silent-circuits`
- `longest-truce`
- `radio-diversity`
- `echo-distance`
- `mirror-dust`
- `skyline-blocks`
- `twin-freight`
- `merge-kilns`

## Hint levels

1. **Idea** — names the key observation in plain words.
2. **Invariant** — names the fact or edge case that keeps the idea correct.
3. **Steps** — outlines the order of operations without writing code.

Problems outside the ten keep their existing published hints and reveal them one
at a time in the same way.

## API

- `HINTED_PROBLEMS` — frozen map of the ten slugs to three hints.
- `graduatedHints(problem)` — returns `[{level, title, text}]` for a slug, field
  problem id (`cf-...`), or problem object; falls back to `problem.hints`.
- `hintState(problem, revealed)` — returns `{hints, visible, revealed, nextIndex,
  remaining, complete}` with the revealed count clamped to the hint total.

## Practice UI

- The **Hints** tab shows only revealed hints, a progress line (`1 of 3 hints
  shown`) and one reveal control. It starts with no hint content visible.
- The **Hint** button and the beginner **Give me a hint** button reveal the next
  hint in the `#practice-hints` panel. The beginner control scrolls the panel
  into view.
- Changing the problem or variant resets the reveal count. Revealing a hint never
  writes to the editor.

## Checks

- `node --test tests/practice-hints.test.js`
- `node tools/practice-hints-check.mjs http://127.0.0.1:8765` after `npm run build`
  and a local server start. Evidence is written to `.cache/qa/practice-hints.json`.
