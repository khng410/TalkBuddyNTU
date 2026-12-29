# TalkBuddyNTU

*Be brave. Start speaking.*

TalkBuddyNTU is a website where foreign-language students at Nha Trang University (NTU) practise speaking in small
online classes: https://talkbuddyntu.com

Each class has one approved **tutor** and 3-7 students and lasts 30-60 minutes. The site books the seats, takes
attendance from the video server, awards points and lets students spend them in a shop. It is live and free for
learners.

![Home page](docs/nop-bai/anh/1-trang-chu.png)

*The home page, in Vietnamese. The language switch (EN / VI) is at the top left of the hero.*

![Class list](docs/nop-bai/anh/2-danh-sach-lop.png)

*The class list a signed-in student sees. Screenshots come from a local test copy: the people and classes are made up.*

**Competition papers** (written in Vietnamese):

- [Product description](docs/nop-bai/mo-ta-san-pham.md)
- [System design](docs/nop-bai/thiet-ke-he-thong.md): user flows, architecture, database, data flow
- [Installation guide](docs/nop-bai/huong-dan-cai-dat.md)

The rest of this page is for developers and operators.

## Contents

- [What it does](#what-it-does)
- [Tech stack](#tech-stack)
- [How it fits together](#how-it-fits-together)
- [Project layout](#project-layout)
- [Run it on your computer](#run-it-on-your-computer)
- [Tests and checks](#tests-and-checks)
- [Put it online](#put-it-online-free-plans-for-a-trial)
- [Operating the site](#operating-the-site): email, first admin, points, logs, backups, secrets
- [Documentation](#documentation)
- [License](#license)

## What it does

| Area | Summary |
|---|---|
| Sign-in | Google only. The first account must be an `@ntu.edu.vn` address; a personal Google account can be linked so alumni keep access. No passwords. |
| Classes | Tutors create classes (topic, language, level, time, length, seats). Students hold a seat and confirm within 10 minutes. The room opens 10 minutes before the start. Tutors and booked students get a reminder email 10, 30 or 60 minutes before, as each person chooses in Settings. |
| Room | Group video, chat, raise hand, screen share (if the tutor allows). Tutors can mute, remove, block and lock. **Nothing is recorded.** |
| After class | Minutes, notes and chat form a record; students keep private notes and rate the class 1-5 (the tutor never sees who rated). |
| Points and shop | A class counts when the tutor stays 30+ minutes and 3+ students stay 75% of the time. Attendance comes from signed video-server webhooks, not the browser. Points buy avatars, frames, badges, hats and booking priority in five rarity tiers. The point ledger cannot be edited. |
| Safety | Flags for late or no-show tutors and students, reports with required evidence, cheating warnings with an appeal decided by a different admin, automatic locks after repeated warnings. |
| Music | Songs by genre in the header; the sea and Gió move with them. Never in a class room. |
| Admin | Tutor applications, cases, flags, users, shop items, point settings, suspicious-activity list and a full log (CSV export for owners). |

Roles: student, tutor, moderator, owner. One person can be both student and tutor, with two separate point balances.

## Tech stack

| Part | Technology |
|---|---|
| Web app | Next.js 16 (App Router), React 19, TypeScript |
| UI | Tailwind CSS 4, shadcn/ui (Radix), Motion, next-themes |
| Database, sign-in, files | Supabase (PostgreSQL 17, Auth, Storage, Vault, `pg_cron`) |
| Video rooms | LiveKit (server SDK and React components) |
| Email | Resend (the local mail catcher during development) |
| Hosting | Vercel, Singapore region |
| Tests | Vitest against a local Supabase database |

This Next.js version has breaking changes from older ones. Before changing app code, read the matching guide in
`node_modules/next/dist/docs/` (see `AGENTS.md`).

## How it fits together

```
Browser ──► Next.js on Vercel ──► Supabase (Postgres, Auth, Storage)
   │              │  ▲                   ▲
   │              │  └── webhook ── LiveKit ◄── video and audio from browsers
   │              └────────────────────────────► Resend (email)
   └──► LiveKit room (token issued by the server)
                  Supabase pg_cron, every minute ──► POST /api/cron/close-meetings
```

- Business rules live in the database as migrations (`supabase/migrations/`) with row-level
  security. The browser key can read only what the policies allow.
- LiveKit posts join and leave events to `/api/livekit/webhook`; the server signs and verifies them and writes
  attendance. Points are computed from that attendance when a class closes.
- `pg_cron` calls `/api/cron/close-meetings` every minute (authenticated with `CRON_SECRET`) to open, close and
  cancel classes and to queue reminders.
- Every important action is written to a log kept for one year.

## Project layout

```
src/app/            pages and routes: login, meetings (list, new, room), my-meetings, shop, profile, settings,
                    tutor/apply, appeal, report, admin/*, about, privacy, api/{cron,livekit,photo,tutor-photo}
src/components/     shared UI; src/components/ui/ holds the shadcn primitives
src/lib/            server and shared logic: meetings, attendance, points, shop, rarity, safety, flags,
                    cancel, reminders, mail, auth, session, audit, paging, time; for the video room: livekit (calls to
                    the video server), room-access (who may enter and do what), host-actions (the tutor's buttons),
                    presence (who came)
supabase/migrations numbered SQL, the source of truth for the schema
supabase/seed       local seed data
scripts/songs.mjs   makes the music files and their loudness from songs downloaded from incompetech.com (macOS)
tests/              Vitest files (run against the local database)
docs/               competition papers (nop-bai), decisions.md, design specs and plans (superpowers)
public/             static assets
backups/            weekly dumps, ignored by git
livekit.dev.yaml    config for the local LiveKit server
```

`docs/decisions.md` records every decision and the reason for it. Add to it when you make one.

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

Optional: `RESEND_API_KEY`, `MAIL_FROM`, `MAIL_DEV_URL`, `SITE_URL` (see [Email](#email)) and `AI_GATEWAY_API_KEY`
(see [Gió's letters](#giós-letters)).

**Google sign-in.** In Google Cloud Console, create an OAuth client of type "Web application" (consent screen
"External", scopes `openid`, `email`, `profile`, published) with the redirect URI
`http://127.0.0.1:54321/auth/v1/callback`. Put its two values in `.env.local` as
`SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` and `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET`, then restart Supabase
(`npx supabase stop && npx supabase start`).

## Tests and checks

```sh
npm test        # Vitest; ERASES the local database
npm run lint    # ESLint
npm run build   # production build
```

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

## Operating the site

### Email

Cancellations, reminders and warnings are emailed. Online, set `RESEND_API_KEY` and `MAIL_FROM` (an address on your
verified domain). Locally, set `MAIL_DEV_URL=http://127.0.0.1:54324` and read them there.
Set `SITE_URL` to the site's address so that the links in emails work.

### Gió's letters

A student who has been to a class gets one letter a week on My classes. With `AI_GATEWAY_API_KEY` set, and for students who said
yes, DeepSeek V4.1 Flash writes part of it, reached through [Vercel AI Gateway](https://vercel.com/docs/ai-gateway); otherwise the
site's own rules do. Vercel gives $5 of AI credit a month. Do not buy credits: that ends the free ones. When they run out, letters
go on without AI.

### First admin

Sign in once, then run this in the Supabase SQL editor:

```sql
update public.profiles set admin_level = 'owner' where email = 'you@ntu.edu.vn';
```

### Correcting points

The ledger cannot be edited. To fix a mistake, add a new entry in the Supabase SQL editor:

```sql
insert into public.ledger (user_id, role, amount, kind)
select id, 'student', -10, 'correction' from public.profiles where email = 'someone@ntu.edu.vn';
```

### Logs

The site keeps one log for a year and then deletes it. Once a month an owner should download it
(Admin → Log → Download as CSV), keep the file somewhere private (it names people), and delete
copies older than a year.

### Backups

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

#### Restoring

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

### Secrets

`npm install` turns on a check (`.githooks/pre-commit`) that refuses a commit containing a secret. Real values
belong only in `.env.local` and in your host's settings, never in a file that git tracks.

## Documentation

- `docs/nop-bai/`: the three competition papers (Vietnamese) and their figures (`hinh/`, `anh/`).
- `docs/decisions.md`: every decision and why.
- `docs/superpowers/specs/` and `docs/superpowers/plans/`: design specs and build plans.

## License

MIT, see `LICENSE`. The music is by Kevin MacLeod (incompetech.com), licensed under
[Creative Commons: By Attribution 4.0](https://creativecommons.org/licenses/by/4.0/).
