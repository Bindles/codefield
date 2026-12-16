# Working in this checkout with other agents

Several agents and people can share this checkout at the same time. The Kanban
gives one owner per card. The lock tool gives one owner per **path**. Together
they stop two writers from overwriting each other.

The rules are short. Follow them in order.

## 1. Read the board first

```bash
node tools/roadmap.mjs check
node -e "import('./tools/roadmap.mjs').then(async m=>{const fs=await import('node:fs');const c=m.parse(fs.readFileSync('docs/WORKSPACE-KANBAN.md','utf8'));console.log(c.filter(x=>x.state==='Ready').map(x=>x.id).join(' '))})"
```

Take a card that is **Ready** in the board. Do not take a card in Review, Done
or Blocked.

## 2. Claim the card

```bash
node tools/roadmap.mjs claim QA02 your-owner-name
```

One owner may hold one Active card. Use the same owner name for the card and
the locks.

## 3. Claim every path before you edit it

```bash
node tools/agent-work.mjs claim QA02 your-owner-name tools/critical-journey.mjs tests/critical-journey.test.js docs/critical-journey.md
```

- Name the exact files. A directory is not a lock.
- If another owner holds a path, the command exits 1 and names the holder.
  Pick different work, or agree with the holder first.
- The claim is all or nothing: a conflict leaves no partial lock behind.
- Do not claim a file that you only plan to read. Reads never need a lock.

## 4. Check before you start

```bash
node tools/agent-work.mjs check
```

The check fails on a duplicate path, an orphan lock, a stale claim, an Active
card with no claim, or a claim for a card that is not Active. Fix it before you
write code.

## 5. Work, then release

```bash
node tools/agent-work.mjs release QA02 your-owner-name
node tools/roadmap.mjs review QA02 "tests pass, evidence path"
```

Release on the same day. A lock older than four hours is treated as stale and
can be taken over. Do not leave a claim on a card you have finished. Only the
same owner can release or add paths to a claim; a different owner gets a named
refusal. Set `AGENT_LOCK_STALE_MS` to change the stale window; it applies to
both the claim and the check.

## Speed work

Before a performance change, read [performance-playbook.md](performance-playbook.md). Its machine-readable copy is [performance-playbook.json](performance-playbook.json).

- Record the baseline and the result in [performance-notes.md](performance-notes.md), with the raw evidence path, sample count and range.
- Trust bytes, requests and resource counts when timing ranges overlap.
- Run `npm run perf:budget` for any first-paint change. Raise a limit only with a measured reason.
- Keep the layout audit, core workflow and focused probes green. Revert a fast change that breaks layout.
- For a lazy path, test loading, failure, retry, first tap, focus and media changes.

## What the lock protects

- `app/`, `src/`, `server/`, `tools/`, `tests/` and `docs/` mounts.
- Any path inside the checkout, including generated files. Never hand-edit a
  `route-*.bundle.js` or `route-chunk-*.js` file; rebuild instead.
- Claims live in `.agents/`, which is git-ignored. Locks are local to this
  checkout and are not pushed.

## What the lock does not protect

- Two people on two different clones. The Kanban claim is the only cross-clone
  signal. Push often and pull before you start.
- Design decisions, issue comments and chat. Use the card note for those.
- A build that rewrites many files at once. Run builds only when you hold the
  files the build writes, or when no one else is checking the app.
- `git commit`. Commit only when you are asked, and name the card in the
  message.

## When something goes wrong

| Problem | What to do |
| --- | --- |
| Another owner holds your file | Stop. Message the holder or pick another card. |
| Your claim is stale and you still need it | Release it, then claim it again with a new time. |
| `check` reports an orphan lock | The claim file was removed but a lock stayed. Run `release <card> <owner>`; if it still fails, delete `.agents/locks/<hash>.json` for that path. |
| `check` reports a claim without an Active card | The card was closed without a release. Release the claim, then claim the next card. |
| Two agents changed the same file before locks existed | Keep both edits, run the tests, and record the merge in the card evidence. |
| A build half-finished | Re-run `node tools/build-routes.js`; never patch chunks by hand. |

## Why this is a file

The lock is a JSON file created with an exclusive open. Two processes cannot
both create it, so the first writer wins and the second sees a conflict. The
files are small and easy to inspect:

```
.agents/claims/QA02.json          the card claim and its paths
.agents/locks/<sha1 of path>.json one lock per path
```

`node tools/agent-work.mjs status` prints every claim and every problem.
