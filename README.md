# TalkBuddyNTU

*Dive in. Start speaking.*

A website where foreign-language students at Nha Trang University (NTU) practise speaking in small online classes.
It is live and free: **https://talkbuddyntu.com** (sign in with an `@ntu.edu.vn` Google account).

One approved **tutor**, 3 to 7 students, 30 to 60 minutes. The site books the seats, runs the video room, takes
attendance, gives points and helps students practise again afterwards. It is a student project, not an official
service of the university.

![The home page: a day at sea with a seagull, a boat and the words "Dive in. Start speaking."](docs/images/home.png)

| | |
|---|---|
| ![Class list](docs/images/classes.png) **Find a class**, or ask for one | ![Video room](docs/images/room.png) **Speak** in turns; here the tutor's view, cameras off |
| ![Word reef and sea chart](docs/images/my-classes.png) **Practise again** with words from your classes | ![Lucky wheel](docs/images/wheel.png) **Spend points** on a spin or in the shop |

*Screenshots from 29 December 2026, from a local copy. The people and classes are made up.*

**Tiếng Việt:** [Mô tả sản phẩm](docs/nop-bai/mo-ta-san-pham.md) ·
[Thiết kế hệ thống](docs/nop-bai/thiet-ke-he-thong.md) ·
[Hướng dẫn cài đặt](docs/nop-bai/huong-dan-cai-dat.md)

## Contents

- [What it does](#what-it-does)
- [How it is built](#how-it-is-built)
- [Run it on your computer](#run-it-on-your-computer)
- [Tests and checks](#tests-and-checks)
- [Put it online](#put-it-online)
- [Operating the site](#operating-the-site): first admin, email, points, logs, backups, secrets
- [Contributing](#contributing)
- [License](#license)

## What it does

**A class, from start to finish**

1. **Find or ask.** Students book a class by language, level and topic, or ask for one at a time that suits them.
   Others can join the request, and a tutor who takes it books everyone in it.
2. **Get ready.** The class page shows questions to prepare. A reminder email comes 10, 30 or 60 minutes before.
3. **Speak.** The video room opens 10 minutes early, with chat, speaking cards and turns. A student whose turn it is
   can ask for help or pass. The tutor can mute, remove, block and lock the room. **Nothing is recorded.**
4. **Practise again.** Words and mistakes from the tutor's notes become practice cards, and come back over time in a
   "word reef". Each student also gets a weekly letter from Gió, the site's seagull.

**The rest**

| Area | Summary |
|---|---|
| Sign-in | Google only, no passwords. The first account must be `@ntu.edu.vn`; a personal Google account can be linked, so alumni keep access. |
| Points | A class counts when the tutor stays at least 30 minutes and at least 3 students are there for 75% of the tutor's time. Attendance comes from the video server, never from the browser. The point ledger cannot be edited. |
| Shop and wheel | Points buy avatars, frames, badges, hats and early booking, in five rarity tiers, or a spin of the lucky wheel, whose real chances are shown. |
| Habits | A daily challenge, a weekly goal, a gift for 30 days in a row, and events set by the owners. |
| Fair play | Late or missing tutors and students get flags. Reports need evidence. Three cheating warnings block an account for a year; each warning can be appealed, and a different admin decides. |
| Admin | Tutor applications, cases, flags, people, items, events, settings, suspicious activity and a log of every important action. |
| Comfort | Light and dark, phone and computer, less motion if you ask for it, and optional music outside the class room. |

Roles: student, tutor, moderator, owner. One person can be both student and tutor, with a separate point balance for each.

## How it is built

| Part | Technology |
|---|---|
| Web app | Next.js 16 (App Router), React 19, TypeScript |
| Look | Tailwind CSS 4, shadcn/ui, Motion |
| Database, sign-in, files | Supabase (PostgreSQL 17) |
| Video rooms | LiveKit |
| Email | Resend |
| Hosting | Vercel |
| Tests | Vitest against a local Supabase |

```
Browser ──► Next.js on Vercel ──► Supabase (database, sign-in, files)
   │              ▲   │  ▲             │
   │              │   │  └─────────────┘ every minute: POST /api/cron/close-meetings
   │     webhook: │   └──► Resend (email)
   │   who came,  │
   │     who left │
   └──────────► LiveKit (video and audio; the server hands out the key to each room)
```

- **The server does the talking.** The tables are closed to the browser's key; every read and change goes through
  Next.js.
- **Rules about points, bookings and flags are database functions** in `supabase/migrations`, so two people pressing at
  once cannot break them.
- **Attendance comes from LiveKit's signed messages** to `/api/livekit/webhook`. Points are worked out from it when the
  class closes, and paid when the tutor confirms who took part, or by themselves after 24 hours.
- **Once a minute the database calls the site** to cancel classes whose tutor is 15 minutes late, close finished ones,
  pay overdue points, send emails and delete old logs and evidence.

```
src/app/             pages, forms and API routes
src/components/      shared parts of the screen (ui/ holds the shadcn ones)
src/lib/             the logic between the pages and the database. Start with:
                       meetings, requests   classes, seats, class requests
                       room-access          who may enter the video room, and what they may do
                       host-actions         the tutor's buttons in the room
                       presence, points     who came, and what it earns
                       web                  how every form action checks the session and reports errors
supabase/migrations/ numbered SQL files: the source of truth for the database
supabase/seed/       starter items for the shop
tests/               Vitest tests
docs/                decisions, designs, the Vietnamese papers and these pictures
livekit.dev.yaml     settings for the local video server
scripts/songs.mjs    prepares the music files (macOS)
```

## Run it on your computer

You need **Node 22**, **Docker** (running) and a Google account. The commands are for macOS and Linux; the
[Vietnamese guide](docs/nop-bai/huong-dan-cai-dat.md) has notes for Windows and common problems.

**1. Get the code**

```sh
git clone https://github.com/khng410/TalkBuddyNTU.git
cd TalkBuddyNTU
npm install
cp .env.example .env.local
```

**2. Google sign-in.** In [Google Cloud Console](https://console.cloud.google.com), set up the consent screen
("External", scopes `openid`, `email`, `profile`, published). Then create an OAuth client of type "Web application" with
the redirect URI `http://127.0.0.1:54321/auth/v1/callback`. Put its two values in `.env.local` as
`SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` and `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET`.

**3. Database**

```sh
npx supabase start
npx supabase status -o env     # shows the values for the next step
```

If you change the Google values later, restart it: `npx supabase stop && npx supabase start`.

**4. Fill in `.env.local`**

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `API_URL` from step 3 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `PUBLISHABLE_KEY` |
| `SUPABASE_SECRET_KEY` | `SECRET_KEY` |
| `DATABASE_URL` | `DB_URL` (used by the tests only) |
| `LIVEKIT_URL` | `ws://127.0.0.1:7880` |
| `LIVEKIT_API_KEY` | `devkey` |
| `LIVEKIT_API_SECRET` | `devsecret-devsecret-devsecret-devsecret` |
| `CRON_SECRET` | any long random text |
| `MAIL_DEV_URL` | `http://127.0.0.1:54324` |
| `SITE_URL` | `http://localhost:3000` |

Leave `RESEND_API_KEY`, `MAIL_FROM` and `AI_GATEWAY_API_KEY` empty.

**5. Video server**, in a second terminal

```sh
docker run --rm -p 7880:7880 -p 7881:7881 -p 7882:7882/udp -v "$PWD/livekit.dev.yaml:/livekit.yaml" \
  livekit/livekit-server --config /livekit.yaml --node-ip 127.0.0.1
```

On Linux, add `--add-host=host.docker.internal:host-gateway` after `docker run`, or attendance is not recorded.

**6. The site**

```sh
npm run dev
```

Open http://localhost:3000 (the video server reports attendance to port 3000, so keep that port) and sign in. Then make
yourself [the first admin](#first-admin) in the local SQL editor at http://127.0.0.1:54323.

**Optional**

- *Classes that close by themselves, and emails:* run this in the same SQL editor. Emails then appear at
  http://127.0.0.1:54324; nothing is really sent.

  ```sql
  select vault.create_secret('http://host.docker.internal:3000', 'app_url');
  select vault.create_secret('YOUR-CRON_SECRET', 'cron_secret');
  ```

- *A full shop:* run `supabase/seed/normal-items.sql` there, then `rarer-items.sql`, once each.

## Tests and checks

> [!WARNING]
> `npm test` **erases the database** that `.env.local` points to. Never point it at the real one.

```sh
npm test        # Vitest; needs the local Supabase running
npm run lint    # ESLint
npm run build   # production build, with the type check
```

GitHub Actions runs the lint and the tests on every pull request and on `main` ([ci.yml](.github/workflows/ci.yml)), against a
throwaway Supabase. Vercel runs the build.

## Put it online

The free plans are enough for a trial. Vercel's free plan is for non-commercial use only; move off it before charging
anyone.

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
4. **Vercel**: import the repository and choose the Singapore region (`sin1`) and set the variables in
   `.env.example`, except `DATABASE_URL`, `MAIL_DEV_URL` and the two `SUPABASE_AUTH_EXTERNAL_GOOGLE_*`. For
   `RESEND_API_KEY` and `MAIL_FROM`, see [Email](#email).
5. In the Supabase SQL editor, tell the database which site to call every minute:

```sql
select vault.create_secret('https://YOUR-SITE', 'app_url');
select vault.create_secret('THE-SAME-VALUE-AS-CRON_SECRET', 'cron_secret');
```

6. Sign in once and make yourself [the first admin](#first-admin).

## Operating the site

### First admin

Sign in once, then run this in the Supabase SQL editor:

```sql
update public.profiles set admin_level = 'owner' where email = 'you@ntu.edu.vn';
```

### Email

Cancellations, new class times, reminders and warnings are emailed. Online, set `RESEND_API_KEY`, `MAIL_FROM` (an address
on your verified domain) and `SITE_URL` (the site's address, for the links in the emails).

### Gió's letters

A student who has been to a class gets one letter a week on My classes. With `AI_GATEWAY_API_KEY` set, and for students who said
yes, DeepSeek V4.1 Flash writes part of it, reached through [Vercel AI Gateway](https://vercel.com/docs/ai-gateway); otherwise the
site's own rules do. Vercel gives $5 of AI credit a month. Do not buy credits: that ends the free ones. When they run out, letters
go on without AI.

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

## Contributing

- This Next.js version differs from older ones. Read the matching guide in `node_modules/next/dist/docs/` before
  changing app code (see `AGENTS.md`).
- A change to the database is a new numbered file in `supabase/migrations`; never edit one that is already online. Apply it
  online **before** the code that needs it.
- Write down each decision and its reason in [`docs/decisions.md`](docs/decisions.md).
- Before changing how something looks, read [`DESIGN.md`](DESIGN.md) and [`PRODUCT.md`](PRODUCT.md). Older designs and
  plans are in `docs/superpowers/`.

## License

MIT, see `LICENSE`. The music is by Kevin MacLeod (incompetech.com), licensed under
[Creative Commons: By Attribution 4.0](https://creativecommons.org/licenses/by/4.0/).
