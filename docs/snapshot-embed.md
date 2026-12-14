# Embed a snapshot (HV03)

Card: **HV03 — Embed a snapshot for authors.** An iframe shows the same
snapshot at 320 to 1024 px with no account and no console error.

Status: delivered on 14 December 2026. The read-only viewer has a **Copy embed
code** button. The embed is the same `snapshot.html` page with `?embed=1`.

## The snippet

```html
<iframe src="https://your-host/app/snapshot.html?embed=1#PAYLOAD"
        title="Codefield snapshot" width="100%" height="420" loading="lazy"
        style="border:0;border-radius:12px;max-width:100%"
        referrerpolicy="no-referrer"></iframe>
```

The button makes this HTML from the current link. The payload stays in the URL
hash, so the host page never sends the code to its server.

## What the embed changes

- The brand and the note are hidden. The language and step stay in the header.
- The action row is hidden, and no link leaves the frame.
- The code area keeps its own scroll for long lines.
- It has no form, no editable field, no run button and no storage write.
- The normal viewer keeps its actions and its **Open a copy in Playground**
  link. Only the embed drops them.

## Check

```bash
node tools/snapshot-embed-check.mjs
node --test tests/share-snapshot.test.js
```

The browser check makes a real payload, puts the embed URL in a real iframe,
and reads the frame document. It checks the code, language, step, action row,
editable fields and sideways scroll at **320, 480, 768 and 1024 px**. Then it
opens the normal viewer and clicks **Copy embed code**.

Result on 14 December 2026, headless Edge 159.0.4402.55: **28/28 checks, 0
console errors**. Evidence is in `.cache/qa/snapshot-embed.json`.

## Hosting notes

- Use the full URL, including `#` and the payload. The snippet builder needs
  an absolute URL and rejects a relative one.
- A strict Content Security Policy needs `frame-src` to include the app origin.
- The frame height is fixed. The page does not tell the host its content height,
  so a long snapshot scrolls inside the frame.
- The page sends `noindex` and `no-referrer`. There is no account, cookie or
  analytics step.
- The 32 KB link cap from HV02 still applies. A very large program cannot be
  embedded as a link.

## Limits

- No auto-resize: the author chooses the height.
- No theme handshake: the embed is dark, like the viewer.
- A snapshot is a copy. Editing the source never changes the embed.
