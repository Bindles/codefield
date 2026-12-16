# Account sync

**One email link. One small row per saved item. The browser copy comes first.**

Account sync is optional. The Playground, Learn, Practice, the offline coach, and every local save work without it. The only account feature is a private copy of **Playground drafts and named versions**.

## What syncs

| Syncs | Stays on the device |
| --- | --- |
| One draft per Playground language | Other tools and their files |
| Up to 50 named versions | Preferences, themes, recall cards, progress |
| The version list as one item | Run traces, outputs, and model settings |

The sync key is `playground.draft.<language>` for a draft and `playground.versions` for the version list. Nothing else uses the account.

## How it works

1. **Sign in with one email link.** The browser asks Supabase to send a magic link to the address. The link returns to the same app path. The client validates the link, stores the session in this browser, and closes the loop.
2. **Write locally first.** A draft or version change writes to `localStorage` under `codefield.sync.v1`, gives the item a monotonic timestamp, and adds its key to a durable queue. This happens before any network call.
3. **Pull, merge, push.** On sign-in, a saved change, or a manual **Sync now**, the client pulls the account rows, merges them by item timestamp, then pushes only queued items in batches of up to 100. The server applies last-write-wins per row.
4. **Keep the local copy.** Signing out clears the session but keeps the local items and queue. A browser that already holds another account's sync data pauses instead of uploading that work to the new account.

The feature is deliberately not real-time. It catches up on sign-in, edit, manual sync, online, and tab focus. Two devices can both edit; the newer timestamp wins per item. A version list on a first connection is merged by version ID so both sides keep their histories.

## Why it is small

- **No account server for this path.** The static site talks to Supabase with a public publishable key. The site Worker only serves files. The older local JSON account API remains for existing local clients, but the browser does not use it.
- **No service-role key in the browser.** Row-level security (RLS) limits every select, insert, and update to `auth.uid() = user_id`. The publishable key can only do what RLS allows.
- **One table and one function.** `sync_items` holds one row per learner and item. `push_sync_items(jsonb)` validates the batch, rejects future timestamps, and applies the newer value.
- **Bounded payloads.** A batch has at most 100 items. One value is at most 512 KiB, one batch is at most 900 KiB, and the app keeps at most 50 named versions.
- **Off the first paint.** `account-sync-loader.js` waits for idle, a draft change, or a magic-link return. The editor paints without the account code.

## Setup

The project is already configured in this checkout. Use these steps for a new project or a new environment.

1. **Create the Supabase project.** Copy its project URL and publishable (anon) key into `app/account-sync-config.js`. Never put the service-role key there. Every value in that file is public.
2. **Apply the migration.** Run `supabase db push`, or paste [`supabase/migrations/202612130001_account_sync.sql`](../supabase/migrations/202612130001_account_sync.sql) into the SQL editor. The migration is safe to run again.
3. **Set the auth URLs.** In Authentication → URL Configuration, set the Site URL to the app URL and add every return URL to the redirect allow list:
   - `http://127.0.0.1:8765/app/`
   - `http://localhost:8765/app/`
   - `https://codefield.freebuff.site/app/`
   - `https://codefield-y3obq4-preview.freebuff.site/app/`
   The client turns `/app/index.html` into `/app/` before it sends the request, so the list only needs the directory URL.
4. **Keep the implicit flow.** The client reads `access_token` and `refresh_token` from the URL hash. A project set to PKCE returns `?code=` instead; the current client will not consume it. Keep the implicit flow, or add a PKCE handler before switching.
5. **Set up email.** The built-in email sender is rate-limited and is for development. Add custom SMTP before a public launch. Keep `{{ .ConfirmationURL }}` in the magic-link template so the link returns to the app.
6. **Check the browser path.** Open the Playground, choose **Sync**, enter an email address, and open the link on the same device. A link opened in another browser can be copied into the dialog instead.

## Security and privacy

- The session is stored in browser storage so the static app can keep the learner signed in. Treat the app origin as trusted and keep third-party scripts off the page.
- RLS is the ownership boundary. The push function uses `security invoker`, so it runs with the caller's rights and cannot read another learner's rows.
- The synced draft and version text **is source code**. The app sends only those two item types and the account email. It does not send run output, traces, preferences, or model keys.
- Signing out removes the local session and keeps the local work. If the browser holds sync data for another account, choose **Use this browser for this account** in the Sync sheet. It clears the old sync queue after a confirmation, reloads, and lets the current Playground draft seed the new account. There is no in-app account deletion yet; remove a test account and its rows in the Supabase dashboard.
- If a service-role key was ever committed or shared, rotate it in Project Settings → API. It is not needed by this feature.

## Legacy local API

The older local-server JSON account API is still served by `server/api.js` at `/api/account` and `/api/sync`. It stores `.cache/account-sync/accounts.json` and sends a six-digit code when `CODEFIELD_SIGNIN_WEBHOOK` is set. The current browser sheet does not call it. Keep it for local clients that already use it; do not mix that store with the Supabase path. New work should use the email-link flow above.

## Limits

- One draft per language and one version list. A new language creates a new item.
- Last-write-wins only compares whole items. The app has no line-level merge or conflict screen.
- Sync needs an internet connection and a configured Supabase project. Without both, the app keeps working and the queue waits.
- Email delivery, link expiry, and rate limits belong to Supabase. The app does not promise a fixed expiry time.

## Checks

```bash
node --test tests/account-sync.test.js tests/account-sync-supabase.test.js
```

The first file checks the local queue, merge rules, and the legacy server API. The second checks the email link, redirect normalization, session refresh, pull, push, batching, validation errors, sign-out, and the rule that the browser config never contains a service-role key.

The static site is built with `npm run build` and staged with `npm run sites:stage`. The current account path needs no server route.
