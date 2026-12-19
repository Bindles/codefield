# Embed a snapshot (HV03 + EC02)

Card: **HV03 — Embed a snapshot for authors.** An iframe shows the same
snapshot at 320 to 1024 px with no account and no console error.

Card: **EC02 — Embed theme and height reporting.** The snippet accepts a
theme option and the embedded viewer reports its content height to the host.

Status: delivered on 17 December 2026. The read-only viewer has a **Copy embed
code** button. The embed is the same `snapshot.html` page with `?embed=1`.

## The snippet

```html
<iframe src="https://your-host/app/snapshot.html?embed=1#PAYLOAD"
        title="Codefield snapshot" width="100%" height="420" loading="lazy"
        data-theme="dark" data-height="fixed"
        style="border:0;border-radius:12px;max-width:100%"
        referrerpolicy="no-referrer"></iframe>
<script>(function(){/* host height listener */})();</script>
```

The button makes this HTML from the current link. The payload stays in the URL
hash, so the host page never sends the code to its server.

### Theme option

`embedSnippet(url, {theme})` accepts `dark` (default), `light` or `auto`.
`light` and `auto` add `theme=light` or `theme=auto` to the embed URL and set
`data-theme` on the iframe. `auto` follows the host page's
`prefers-color-scheme`. The default `dark` URL stays unchanged.

### Height reporting

The embedded viewer sends this message to its parent page on load and on
resize:

```js
{type: 'codefield:snapshot-height', height: 512}
```

The host listener in the snippet checks the message source and type, clamps the
height to 120–4000 px, and stores it in `data-reported-height`. When the iframe
has `data-height="auto"`, the listener also sets the iframe height. A fixed
height iframe keeps its author-chosen height.

Use `embedSnippet(url, {height: 'auto'})` for auto height. The initial height is
420 px until the first report arrives. The viewer sends no height message when
it is opened normally (not inside an iframe).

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
editable fields, light theme and height messages at **320, 480, 768 and 1024
px**. Then it opens the normal viewer, clicks **Copy embed code**, and checks
the default and light/auto snippets.

## Hosting notes

- Use the full URL, including `#` and the payload. The snippet builder needs
  an absolute URL and rejects a relative one.
- A strict Content Security Policy needs `frame-src` to include the app origin.
- The default frame height is fixed. Use `height: 'auto'` to let the host
  listener follow the reported content height.
- The page sends `noindex` and `no-referrer`. There is no account, cookie or
  analytics step.
- The 32 KB link cap from HV02 still applies. A very large program cannot be
  embedded as a link.

## Limits

- Auto height is a best-effort report from the iframe. A host with a strict
  CSP must allow the inline listener script, or copy the listener into its own
  script.
- A snapshot is a copy. Editing the source never changes the embed.
