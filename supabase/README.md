# Supabase for Codefield account sync

Codefield uses Supabase Auth for one email link and one private table for Playground drafts and named versions. The browser uses the public publishable (anon) key. Row-level security owns every row.

Read the full how-and-why guide in [`docs/account-sync.md`](../docs/account-sync.md).

## Project

- Project ref: `lqwemvahaqyvwrytqrpd`
- Browser URL and publishable key: [`app/account-sync-config.js`](../app/account-sync-config.js)
- Migration: [`migrations/202612130001_account_sync.sql`](./migrations/202612130001_account_sync.sql)

The publishable key is safe to ship. The service-role key is not. Never put a service-role key, database password, or SMTP secret in the app or in this directory.

## Apply the schema

Use the Supabase CLI from this directory:

```bash
supabase link --project-ref lqwemvahaqyvwrytqrpd
supabase db push
```

Or paste the migration into the SQL editor. It creates:

- `public.sync_items`: one row per user and item key, with a 512 KiB value limit.
- `public.push_sync_items(jsonb)`: validates a batch of up to 100 items, rejects timestamps more than 10 minutes in the future, and applies last-write-wins on `updated_at`.
- RLS policies for select, insert, and update, limited to `auth.uid() = user_id`.

Run the migration again after a schema change. The statements are safe to repeat.

## Auth settings

In Authentication → URL Configuration:

- **Site URL:** `https://codefield.freebuff.site/app/`
- **Redirect URLs:** add `https://codefield.freebuff.site/app/`, `https://codefield-y3obq4-preview.freebuff.site/app/`, `http://127.0.0.1:8765/app/`, and `http://localhost:8765/app/`.

The client calls `/auth/v1/otp` with `redirect_to` set to the current app path (query and hash removed; `/app/index.html` becomes `/app/`). A return URL that is not on the allow list will be rejected by Supabase.

Keep the project on the implicit flow. The client reads `access_token` and `refresh_token` from the URL hash, not a PKCE `?code=` parameter.

Email:

- The built-in sender is for development and has a low rate limit.
- Add custom SMTP under Authentication → Email before a public launch.
- Keep `{{ .ConfirmationURL }}` in the magic-link template. Do not change it to a code template unless the client changes too.

## Data and limits

| Limit | Value |
| --- | ---: |
| Items per push | 100 |
| One item value | 512 KiB |
| One batch | 900 KiB |
| Item key | 96 characters, lowercase, digits, `.`, `_`, `:`, `-` |
| Client versions | 50 |

Only `playground.draft.<language>` and `playground.versions` are used. The synced draft and version text is source code. The table stores no run output, traces, preferences, or model keys.

## Security

- The client sends the publishable key as `apikey` and the user's access token as `Bearer`. It never has the service-role key.
- RLS is the ownership boundary. The RPC is `security invoker` and sets `search_path = public`.
- Signing out calls `/auth/v1/logout?scope=local` and clears the browser session. Local work remains.
- If a service-role key was ever exposed, rotate it in Project Settings → API. This feature does not need it.

## Checks

```bash
node --test tests/account-sync.test.js tests/account-sync-supabase.test.js
```

The transport tests use a fake Supabase endpoint; they do not send email or write to the real project. A manual check uses the Playground's **Sync** dialog and a real email address.

## Legacy local API

The older local server API remains at `/api/account` and `/api/sync` for local clients that already use it. It stores `.cache/account-sync/accounts.json`. The current browser sheet uses the Supabase path above and does not call these routes. Do not mix the two stores.
