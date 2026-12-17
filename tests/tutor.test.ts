import sharp from 'sharp';
import { beforeAll, describe, expect, test } from 'vitest';
import { loadProfile } from '@/lib/auth';
import { applicationOf, approveTutor, declineTutor, listApplications, pickedLanguages, submitApplication, tutorPhoto } from '@/lib/tutor';
import { setTutorStatus } from '@/lib/users';
import { anon, createUser, resetDb, sql } from './helpers';

const good = {
  major: 'English Studies',
  year: '3',
  languages: [{ language: 'English', level: 'C1' }],
  certificate: 'IELTS 7.5',
  why: 'I like helping people speak.',
  agreed: true,
};
const picture = () => sharp({ create: { width: 3000, height: 2000, channels: 3, background: '#3bbfcb' } }).png().toBuffer();

describe('tutor application', () => {
  beforeAll(resetDb);

  test('an application is saved and becomes pending', async () => {
    const user = await createUser();
    await submitApplication(user.id, good, await picture());
    expect((await loadProfile(user.id)).tutorStatus).toBe('pending');
    expect(await applicationOf(user.id)).toMatchObject({ major: good.major, year: '3', languages: good.languages, hasPhoto: true, declineReason: null });
    const meta = await sharp(Buffer.from((await tutorPhoto(user.id, user.id))!, 'base64')).metadata();
    expect([meta.format, meta.width]).toEqual(['webp', 1600]);
  });

  test.each([
    [{ major: ' ' }, 'major'],
    [{ major: 'x'.repeat(121) }, 'major'],
    [{ year: '7' }, 'year'],
    [{ languages: [] }, 'language'],
    [{ languages: [{ language: '', level: 'B2' }] }, 'language'],
    [{ languages: [{ language: 'English', level: 'Z9' }] }, 'level.*English'],
    [{ languages: [{ language: 'English', level: 'C1' }, { language: 'German', level: '' }] }, 'level.*German'],
    [{ certificate: 'x'.repeat(201) }, 'certificate'],
    [{ why: '' }, 'why'],
    [{ why: 'x'.repeat(1001) }, 'why'],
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
});

const mails = (id: string) => sql('select subject, body from emails where to_user = $1', [id]);
const applicant = async () => {
  const user = await createUser();
  await submitApplication(user.id, good, await picture());
  return user;
};

describe('deciding an application', () => {
  beforeAll(resetDb);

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
    await expect(setTutorStatus(admin.id, b.id, 'none')).rejects.toThrow('reason');
    expect((await loadProfile(b.id)).tutorStatus).toBe('pending');
    await setTutorStatus(admin.id, a.id, 'none');
    expect((await loadProfile(a.id)).tutorStatus).toBe('none');
  });

  test('line breaks count once, as the text box counts them', async () => {
    const [admin, user] = [await createUser({ adminLevel: 'owner' }), await createUser()];
    const long = (n: number) => 'a\r\n'.repeat(n / 2);
    await submitApplication(user.id, { ...good, why: long(1000) });
    expect((await applicationOf(user.id))!.why).not.toContain('\r');
    await declineTutor(admin.id, user.id, long(500));
    expect((await loadProfile(user.id)).tutorStatus).toBe('none');
  });

  test('someone whose account was deactivated is not in the list', async () => {
    const [admin, user] = [await createUser({ adminLevel: 'owner' }), await applicant()];
    await sql('update profiles set is_active = false where id = $1', [user.id]);
    expect((await listApplications(admin.id)).map((a) => a.userId)).not.toContain(user.id);
  });

  test('the list shows who is waiting, with or without details', async () => {
    await resetDb();
    const admin = await createUser({ adminLevel: 'owner' });
    const [old, sent] = [await createUser({ tutorStatus: 'pending' }), await applicant()];
    expect((await listApplications(admin.id)).map((a) => [a.userId, a.details !== null])).toEqual([[sent.id, true], [old.id, false]]);
    await expect(listApplications(sent.id)).rejects.toThrow('admin');
  });
});

describe('the languages on the form', () => {
  const form = (fields: Record<string, string>, ticked: string[]) => {
    const f = new FormData();
    for (const l of ticked) f.append('language', l);
    for (const [k, v] of Object.entries(fields)) f.set(k, v);
    return f;
  };

  test('ticked languages are read, with the other one by its name', () => {
    expect(pickedLanguages(form({ 'level-English': 'C1', 'level-Other': 'B2', otherLanguage: 'German' }, ['English', 'Other']))).toEqual([
      { language: 'English', level: 'C1' },
      { language: 'German', level: 'B2' },
    ]);
  });

  test.each([
    [{ 'level-Japanese': 'B1' }, 'Japanese'],
    [{ 'level-Other': 'B1' }, 'Other'],
    [{ otherLanguage: 'German' }, 'Other'],
  ])('filled in but not ticked is refused, not dropped: %o', (fields, name) => {
    expect(() => pickedLanguages(form({ 'level-English': 'C1', ...fields }, ['English']))).toThrow(name);
  });
});
