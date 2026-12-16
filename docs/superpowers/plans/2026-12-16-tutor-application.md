# Tutor Application Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** "Become a tutor" collects a real application, an admin approves or declines it with a reason, and the applicant is emailed.

**Architecture:** One `tutor_applications` row per person beside the unchanged `profiles.tutor_status`. Every state change is a Postgres function (atomic, permission checked, logged, email queued in `emails`). Pages call them through `src/lib/tutor.ts`.

**Tech Stack:** Next.js 16.5 (read `node_modules/next/dist/docs/` before writing Next code), React 19, Supabase Postgres, `sharp`, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-16-tutor-application-design.md`

## Global Constraints

- No new dependencies.
- Required: major (1-120 chars), year (`1`, `2`, `3`, `4`, `5+`, `lecturer`), at least one language with a level, why (1-1,000 chars), agreement to the rules. Optional: certificate (up to 200 chars), one photo.
- Decline reason: required, 1-500 characters.
- Photo: re-encoded webp, longest side at most 1600 px, seen only by admins and its owner, deleted once decided.
- New table: row level security on, `anon` and `authenticated` revoked, `service_role` granted. New functions: same revoke/grant as `0008_admin.sql`.
- Page text is in English, in plain words.
- Tests empty the database. Before running any, check that `DATABASE_URL` in `.env.local` points to `127.0.0.1`.
- Do not push the migration to the live database or deploy without the owner's OK. The migration must go live before the code.
- Commit each task by path; end messages with the `Co-Authored-By` line from the session.

## Review Focus

- A large phone photo: the browser shrinks it before sending, so the form is not refused by the 4 MB limit (Task 3, hand check).
- Sending twice (double click or two tabs): the second is refused, the first answers stay (Task 1 test).
- A person already `pending` from the old button: can send answers; the admin page shows "No details yet" and can still decide (Tasks 1, 2).
- A refused form: typed answers and the chosen photo stay (Task 3, hand check).
- "Other" language ticked but left blank, or a level outside the list: refused with a message naming the problem (Task 1 test).

---

### Task 1: Store an application

**Files:**
- Create: `supabase/migrations/0025_tutor_applications.sql`, `src/lib/tutor.ts`, `src/lib/tutor-options.ts`
- Modify: `src/lib/photo.ts`, `src/lib/users.ts` (remove `applyAsTutor`), `tests/users.test.ts` (drop its two `applyAsTutor` tests)
- Test: `tests/tutor.test.ts`

**Interfaces:**
- Produces:
  - `tutor-options.ts` (no `server-only`): `LANGUAGES = ['English','Japanese','Chinese','Korean','French']`, `LEVELS = ['A1','A2','B1','B2','C1','C2']`, `YEARS = ['1','2','3','4','5+','lecturer']`, `RULES: string[]`
  - `type ApplicationInput = { major: string; year: string; languages: { language: string; level: string }[]; certificate: string; why: string; agreed: boolean }`
  - `submitApplication(userId: string, input: ApplicationInput, photo?: Buffer): Promise<void>`
  - `applicationOf(userId: string): Promise<Application | null>`, where `type Application = Omit<ApplicationInput,'agreed'> & { hasPhoto: boolean; submittedAt: string; declineReason: string | null }`
  - `tutorPhoto(viewerId: string, userId: string): Promise<string | null>` (base64; `null` unless viewer is the owner or an active admin)
  - `photo.ts`: `readable(bytes: Buffer): Promise<Buffer>`

`RULES`, exact text:
1. Be on time. If you cannot make a class, cancel it as early as you can.
2. Keep the class about practising the language.
3. Be patient and respectful. No insults or harassment.
4. Do not record, screenshot or share students' video or chat.
5. Tick only the students who really took part.

- [ ] **Step 1: Write the failing tests** in `tests/tutor.test.ts` (`beforeAll(resetDb)`; `good` is a valid `ApplicationInput`; `picture` as in `tests/photo.test.ts`, 3000x2000)

```ts
test('an application is saved and becomes pending', async () => {
  const user = await createUser();
  await submitApplication(user.id, good, await picture());
  expect((await loadProfile(user.id)).tutorStatus).toBe('pending');
  expect(await applicationOf(user.id)).toMatchObject({ major: good.major, year: '3', languages: good.languages, hasPhoto: true, declineReason: null });
  const meta = await sharp(Buffer.from((await tutorPhoto(user.id, user.id))!, 'base64')).metadata();
  expect([meta.format, meta.width]).toEqual(['webp', 1600]);
});

test.each([
  [{ major: ' ' }, 'major'], [{ major: 'x'.repeat(121) }, 'major'], [{ year: '7' }, 'year'],
  [{ languages: [] }, 'language'], [{ languages: [{ language: '', level: 'B2' }] }, 'language'],
  [{ languages: [{ language: 'English', level: 'Z9' }] }, 'level'],
  [{ certificate: 'x'.repeat(201) }, 'certificate'], [{ why: '' }, 'why'], [{ why: 'x'.repeat(1001) }, 'why'],
  [{ agreed: false }, 'rules'],
])('refuses %o', async (over, word) => {
  const user = await createUser();
  await expect(submitApplication(user.id, { ...good, ...over })).rejects.toThrow(new RegExp(word, 'i'));
  expect((await loadProfile(user.id)).tutorStatus).toBe('none');
});

test('a second send is refused and keeps the first', async () => {
  const user = await createUser();
  await submitApplication(user.id, good);
  await expect(submitApplication(user.id, { ...good, major: 'Other' })).rejects.toThrow('already');
  expect((await applicationOf(user.id))!.major).toBe(good.major);
});

test('someone pending from the old button can send answers; an approved tutor cannot', async () => {
  await submitApplication((await createUser({ tutorStatus: 'pending' })).id, good);
  await expect(submitApplication((await createUser({ tutorStatus: 'approved' })).id, good)).rejects.toThrow('already');
});

test('the photo and answers are closed to others and to the browser key', async () => {
  const [user, other] = [await createUser(), await createUser()];
  const admin = await createUser({ adminLevel: 'moderator' });
  await submitApplication(user.id, good, await picture());
  expect(await tutorPhoto(other.id, user.id)).toBeNull();
  expect(await tutorPhoto(admin.id, user.id)).not.toBeNull();
  expect((await anon().from('tutor_applications').select('*')).data ?? []).toHaveLength(0);
});
```

- [ ] **Step 2: Run** `npx vitest run tests/tutor.test.ts`. Expected: FAIL, `@/lib/tutor` not found.
- [ ] **Step 3: Implement.**
  - Migration: table `tutor_applications(user_id uuid primary key references profiles on delete cascade, major text, year text, languages jsonb, certificate text default '', why text, photo text, submitted_at timestamptz default now(), decline_reason text)`, with length and value checks matching Global Constraints and `photo` at most 4,000,000 characters.
  - Function `apply_as_tutor(p_user, p_major, p_year, p_languages, p_certificate, p_why, p_photo)`: lock the profile row; allow only status `none`, or `pending` with no application row, else raise `You have already applied or are already a tutor`; upsert the row (resetting `submitted_at` and `decline_reason`); set `pending`; `log_event(p_user, 'tutor.apply', p_user, ...)`.
  - `submitApplication` trims and validates first (messages name the field: "major", "year", "language", "level", "certificate", "why", "rules"), then runs `readable` on the photo if given. A language is any non-blank name up to 40 characters; the level must be in `LEVELS`.
  - `readable`: the same refusals as `shrink`, `.rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 })`. Share the checks with `shrink`; do not copy them.
  - Delete `applyAsTutor`.
- [ ] **Step 4: Run** `npx supabase migration up`, then `npx vitest run tests/tutor.test.ts tests/users.test.ts tests/photo.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit** "Store a tutor application".

`src/app/tutor/apply/page.tsx` still imports `applyAsTutor` until Task 3, so the build is checked there.

### Task 2: Decide an application

**Files:**
- Modify: `supabase/migrations/0025_tutor_applications.sql`, `src/lib/tutor.ts`
- Test: `tests/tutor.test.ts`

**Interfaces:**
- Consumes: Task 1.
- Produces:
  - `approveTutor(adminId: string, userId: string): Promise<void>`
  - `declineTutor(adminId: string, userId: string, reason: string): Promise<void>`
  - `listApplications(adminId: string): Promise<{ userId: string; name: string; email: string; details: Application | null }[]>` (status `pending` only, oldest `submitted_at` first, people with no details last)

- [ ] **Step 1: Write the failing tests** (`mails(id)` = `sql('select subject, body from emails where to_user = $1', [id])`; `applicant()` = a user who has submitted `good` with a photo)

```ts
test('approve: tutor, one email, photo gone, second decision refused', async () => {
  const [admin, user] = [await createUser({ adminLevel: 'moderator' }), await applicant()];
  await approveTutor(admin.id, user.id);
  expect((await loadProfile(user.id)).tutorStatus).toBe('approved');
  expect((await applicationOf(user.id))!.hasPhoto).toBe(false);
  expect(await mails(user.id)).toHaveLength(1);
  await expect(declineTutor(admin.id, user.id, 'late')).rejects.toThrow('waiting');
});

test('decline: reason kept, emailed, logged, photo gone, and they may apply again', async () => {
  const [admin, user] = [await createUser({ adminLevel: 'owner' }), await applicant()];
  await declineTutor(admin.id, user.id, 'Add your certificate');
  expect((await loadProfile(user.id)).tutorStatus).toBe('none');
  expect(await applicationOf(user.id)).toMatchObject({ declineReason: 'Add your certificate', hasPhoto: false });
  expect((await mails(user.id))[0].body).toContain('Add your certificate');
  expect(await sql(`select reason from audit where action = 'tutor.decline' and subject_id = $1`, [user.id])).toEqual([{ reason: 'Add your certificate' }]);
  await submitApplication(user.id, good);
  expect((await applicationOf(user.id))!.declineReason).toBeNull();
});

test('who may decide, and what a reason must be', async () => {
  const user = await applicant();
  const boss = await createUser({ adminLevel: 'owner' });
  await expect(approveTutor((await createUser()).id, user.id)).rejects.toThrow('admin');
  await expect(declineTutor((await createUser()).id, user.id, 'no')).rejects.toThrow('admin');
  await expect(declineTutor(boss.id, user.id, ' ')).rejects.toThrow('reason');
  await expect(declineTutor(boss.id, user.id, 'x'.repeat(501))).rejects.toThrow('reason');
  const self = await createUser({ adminLevel: 'owner', tutorStatus: 'pending' });
  await expect(approveTutor(self.id, self.id)).rejects.toThrow('own');
  await expect(declineTutor(self.id, self.id, 'no')).rejects.toThrow('own');
});

test('the People page buttons also tidy up', async () => {
  const [admin, a, b] = [await createUser({ adminLevel: 'owner' }), await applicant(), await applicant()];
  await setTutorStatus(admin.id, a.id, 'approved');
  expect((await applicationOf(a.id))!.hasPhoto).toBe(false);
  expect(await mails(a.id)).toHaveLength(1);
  await setTutorStatus(admin.id, b.id, 'none');
  expect((await applicationOf(b.id))!.hasPhoto).toBe(false);
});

test('the list shows who is waiting, with or without details', async () => {
  await resetDb();
  const admin = await createUser({ adminLevel: 'owner' });
  const [old, sent] = [await createUser({ tutorStatus: 'pending' }), await applicant()];
  expect((await listApplications(admin.id)).map((a) => [a.userId, a.details !== null])).toEqual([[sent.id, true], [old.id, false]]);
  await expect(listApplications(sent.id)).rejects.toThrow('admin');
});
```

- [ ] **Step 2: Run** `npx vitest run tests/tutor.test.ts`. Expected: new tests FAIL.
- [ ] **Step 3: Implement** in the same migration (not yet live):
  - `create or replace set_tutor_status`: the body from `0008_admin.sql`, plus: any change sets the application's `photo = null` and `decline_reason = null`; a change to `approved` from another status inserts one email.
  - `approve_tutor(p_actor, p_target)`: lock the profile row, raise `This application is no longer waiting` unless `pending`, call `set_tutor_status` (it already refuses non-admins and self-approval).
  - `decline_tutor(p_actor, p_target, p_reason)`: `require_may_act_on`; raise `You cannot decide your own application`; same lock and check; set `none`; store the reason and null the photo; insert the email; `log_event(p_actor, 'tutor.decline', p_target, null, '"pending"', '"none"', p_reason)`.
  - Email subjects and bodies: `You are now a tutor` / `Your tutor application was approved. You can now host classes: {site}/meetings/new` and `Your tutor application` / `Your application was not approved.\n\nReason: <reason>\n\nYou can fix your answers and apply again: {site}/tutor/apply`.
  - `listApplications` calls `assertAdmin`.
- [ ] **Step 4: Run** `npx supabase db reset`, then `npm test`. Expected: PASS. (`db reset` wipes the local database; reload `supabase/seed/normal-items.sql` if you want the shop items back.)
- [ ] **Step 5: Commit** "Approve or decline a tutor application".

### Task 3: The application page

**Files:**
- Modify: `src/app/tutor/apply/page.tsx`, `src/components/photo-input.tsx`, `src/app/meetings/class-builder.tsx` (import `LANGUAGES`, `LEVELS`)
- Create: `src/app/tutor/apply/form.tsx` (client), `src/app/tutor/apply/answers.tsx`, `src/app/api/tutor-photo/[id]/route.ts`

**Interfaces:**
- Consumes: `submitApplication`, `applicationOf`, `tutorPhoto`, `tutor-options`, `getSettings().tutor_points`, `attempt()`.
- Produces: `<Answers userId={string} details={Application} />` (used by Task 4); `GET /api/tutor-photo/<userId>`; `PhotoInput` props `{ required?: boolean; max?: number; label?: string }`, defaults `true`, `1024`, `Choose a photo`.

- [ ] **Step 1: Photo route**, as `src/app/api/photo/[id]/route.ts`, but through `tutorPhoto`, with `Cache-Control: private, no-store`; 404 when `null`.
- [ ] **Step 2: Page.** Intro: "Tutors host small online speaking classes. You earn N points for each class that counts, to spend in the tutor shop. Tutors are students or lecturers in a foreign-language major, and an admin approves each one." By status:
  - `none`: the form; above it, when declined, "Your last application was not approved: <reason>", with old answers filled in.
  - `pending` with details: "Waiting for review. We will email you." and `<Answers>`. Without details: the form, after "Please add your details so an admin can review you."
  - `approved`: unchanged, including blocked students.
- [ ] **Step 3: Form.** `useActionState` with `attempt('/tutor/apply', ...)`, `onReset={(e) => e.preventDefault()}`, `ErrorBanner` beside the button, as in `class-builder.tsx`. A checkbox and level `<select>` per language, plus "Other" with a name field. Certificate field, `<PhotoInput required={false} max={1600} label="Choose a certificate photo" />` with "Only admins see it. It is deleted after the decision.", why `<textarea maxLength={1000}>`, the five `RULES` and a required "I agree" box. Button "Send application". Every control has a visible label or `aria-label`.
- [ ] **Step 4: Run** `npm run lint && npx tsc --noEmit && npm test && npm run build`. Expected: all pass.
- [ ] **Step 5: Hand check** with `npm run dev` at phone and desktop width, light and dark: send with "Other" left blank (answers and photo stay), then with a photo over 4 MB (goes through), and see "Waiting for review".
- [ ] **Step 6: Commit** "Ask applicants about themselves".

### Task 4: The admin page

**Files:**
- Create: `src/app/admin/tutors/page.tsx`
- Modify: `src/components/header.tsx` (`adminPages`, after People: `{ href: '/admin/tutors', label: 'Tutor applications' }`)

**Interfaces:**
- Consumes: `listApplications`, `approveTutor`, `declineTutor`, `<Answers>`.

- [ ] **Step 1: Page**, guarded like `admin/users/page.tsx` (`notFound()` for non-admins; actions use `requireAdmin` and `act('/admin/tutors', ...)`). One card per application: name, email, date sent (`formatVN`), `<Answers>` or "No details yet", an **Approve** button, and a form with a required `maxLength={500}` reason and **Decline**. Empty list: "No applications are waiting."
- [ ] **Step 2: Run** `npm run lint && npx tsc --noEmit && npm run build`. Expected: pass.
- [ ] **Step 3: Hand check** with a second account or a test admin: decline, see the reason on the apply page and the email at `http://127.0.0.1:54324` (sent by the cron route), apply again, approve. Check the header still fits at 1024 px with one more admin link.
- [ ] **Step 4: Commit** "Let admins review tutor applications".

### Task 5: Say so

**Files:**
- Modify: `src/app/privacy/page.tsx`, `src/components/home.tsx` (both FAQ answers), `docs/nop-bai/huong-dan-cai-dat.md` (around line 124), `docs/nop-bai/thiet-ke-he-thong.md` (approval diagram and table list), `docs/decisions.md`

- [ ] **Step 1: Privacy**, under "What we store": "If you apply to be a tutor: your major, year, languages, certificate and your reasons, and a certificate photo if you add one. Only you and admins see them. The photo is deleted once your application is decided."
- [ ] **Step 2: FAQ.** "Sign in, choose “Become a tutor” and fill in a short application. Tutors are students or lecturers in a foreign-language major, and an admin reviews each one." and the same in Vietnamese: "Đăng nhập, chọn “Become a tutor” và điền đơn ngắn. Trợ giảng là sinh viên hoặc giảng viên ngành ngoại ngữ, và được quản trị viên xét duyệt từng đơn."
- [ ] **Step 3: Competition documents and decision log.** Describe the form and the review page where approval is described; log any choice made while building. The Word copies outside the repo are not rebuilt: tell the owner.
- [ ] **Step 4: Run** `npm run lint && npm run build`. Expected: pass.
- [ ] **Step 5: Commit** "Describe the tutor application".
