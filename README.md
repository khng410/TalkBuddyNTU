# TalkBuddyNTU

Website giúp sinh viên Trường Đại học Nha Trang luyện nói ngoại ngữ trong các lớp nhỏ trực tuyến: https://talkbuddyntu.com

Tài liệu dự thi:

- [Mô tả sản phẩm](docs/nop-bai/mo-ta-san-pham.md)
- [Thiết kế hệ thống](docs/nop-bai/thiet-ke-he-thong.md)
- [Hướng dẫn cài đặt](docs/nop-bai/huong-dan-cai-dat.md)

---

The rest of this page is the developer's and operator's notes, in English.

A website where foreign-language students at Nha Trang University practise speaking in online meeting rooms.
Design: `docs/superpowers/specs/`. Build plan: `docs/superpowers/plans/`.

## Run it on your computer

Needs Node 22 and Docker.

```sh
npm install
npx supabase start                # database and sign-in; emails appear at http://127.0.0.1:54324 (see "Google sign-in" below)
cp .env.example .env.local        # fill in from `npx supabase status -o env` (see below)
docker run --rm -p 7880:7880 -p 7881:7881 -p 7882:7882/udp -v "$PWD/livekit.dev.yaml:/livekit.yaml" \
  livekit/livekit-server --config /livekit.yaml --node-ip 127.0.0.1   # video server
npm run dev
```

| `.env.local` | value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `API_URL` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `PUBLISHABLE_KEY` |
| `SUPABASE_SECRET_KEY` | `SECRET_KEY` |
| `DATABASE_URL` | `DB_URL` |
| `LIVEKIT_URL` | `ws://127.0.0.1:7880` |
| `LIVEKIT_API_KEY` / `LIVEKIT_API_SECRET` | `devkey` / `devsecret-devsecret-devsecret-devsecret` |
| `CRON_SECRET` | any long random text |

**Google sign-in.** In Google Cloud Console, create an OAuth client of type "Web application" (consent screen
"External", scopes `openid`, `email`, `profile`, published) with the redirect URI
`http://127.0.0.1:54321/auth/v1/callback`. Put its two values in `.env.local` as
`SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` and `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET`, then restart Supabase
(`npx supabase stop && npx supabase start`).

`npm test` **erases the local database**. Never point `.env.local` at the real one.

## Put it online (free plans, for a trial)

Vercel's free plan is for non-commercial use only; move off it before charging anyone.

1. **Supabase** (supabase.com): create a project, then `npx supabase link` and `npx supabase db push --remote`
   (without `--remote` the command changes your local database).
2. Sign-in:
   - Google Cloud Console: add the redirect URI `https://YOUR-PROJECT.supabase.co/auth/v1/callback` to the OAuth
     client, and publish the consent screen.
   - Supabase, Authentication, Providers: Google **on** with the client ID and secret; Email **off**.
   - Supabase, Authentication, URL configuration: Site URL `https://YOUR-SITE`, redirect URL
     `https://YOUR-SITE/auth/callback`.
   - Supabase, Authentication, Rate limits: raise "Token endpoint requests" above the default 150 per 5 minutes.
     Every sign-in reaches Supabase from the server's address, not the student's.
3. **LiveKit** (cloud.livekit.io): create a project. Add a webhook to `https://YOUR-SITE/api/livekit/webhook`
   and choose the same API key as `LIVEKIT_API_KEY` to sign it. Without the webhook no attendance is recorded,
   and nothing shows an error. Do not enable recording.
4. **Vercel**: import the repository and set every variable in `.env.example` except `DATABASE_URL`.
5. In the Supabase SQL editor, tell the database where to call to close meetings:

```sql
select vault.create_secret('https://YOUR-SITE', 'app_url');
select vault.create_secret('THE-SAME-VALUE-AS-CRON_SECRET', 'cron_secret');
```


## Email

Cancellations and warnings are emailed. Online, set `RESEND_API_KEY` and `MAIL_FROM` (an address on your verified
domain). Locally, set `MAIL_DEV_URL=http://127.0.0.1:54324` and read them there.
Set `SITE_URL` to the site's address so that the links in emails work.

## Backups

Once a week, from a computer you trust (`backups/` is ignored by git; keep the files private, they name people):

```sh
mkdir -p backups
npx supabase db dump --linked -f backups/$(date +%F)-schema.sql
npx supabase db dump --linked --data-only -f backups/$(date +%F)-data.sql
```

Delete copies older than a year. Evidence files live in Supabase Storage and are not part of this dump.

A second copy of these files can be kept off the computer as a password-locked disk image (`hdiutil create
-encryption AES-256` on a Mac). Double-click it and enter the password to get the two files back. Keep the password
somewhere other than the computer that made the backup.

### Restoring

Do **not** load the schema file into an empty database: the result lets the browser key reach the tables, accepts
any email address and never closes classes. Build the database from this repository, then load only the data:

1. Create a new Supabase project, then `npx supabase link` and `npx supabase db push --remote`.
2. Make a file `empty.sql` with these lines, which remove the starting rows that the backup brings itself:

   ```sql
   set session_replication_role = replica;
   do $$ begin execute (select 'truncate ' || string_agg(format('public.%I', tablename), ', ') || ' cascade' from pg_tables where schemaname = 'public'); end $$;
   delete from storage.buckets;
   ```

3. Load both, with the new project's connection string:
   `psql "CONNECTION-STRING" -v ON_ERROR_STOP=1 --single-transaction -f empty.sql -f backups/DATE-data.sql`
4. Redo the settings above that are not in any backup: the two Vault secrets, Google sign-in, the URL and rate
   limit settings, and the new keys in Vercel.

`empty.sql` erases every table: never run it on the live project. Tried on a local database on 2026-12-14, not yet
on a new online project.

## Secrets

`npm install` turns on a check that refuses a commit containing a secret. Real values belong only in
`.env.local` and in your host's settings, never in a file that git tracks.

## First admin

Sign in once, then run this in the Supabase SQL editor:

```sql
update public.profiles set admin_level = 'owner' where email = 'you@ntu.edu.vn';
```

## Correcting points

The ledger cannot be edited. To fix a mistake, add a new entry in the Supabase SQL editor:

```sql
insert into public.ledger (user_id, role, amount, kind)
select id, 'student', -10, 'correction' from public.profiles where email = 'someone@ntu.edu.vn';
```

## Logs

The site keeps one log for a year and then deletes it. Once a month an owner should download it
(Admin → Log → Download as CSV), keep the file somewhere private (it names people), and delete
copies older than a year.

## License

MIT, see `LICENSE`.
