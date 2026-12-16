import sharp from 'sharp';
import { beforeAll, describe, expect, test } from 'vitest';
import { loadProfile } from '@/lib/auth';
import { applicationOf, submitApplication, tutorPhoto } from '@/lib/tutor';
import { anon, createUser, resetDb } from './helpers';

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
    [{ languages: [{ language: 'English', level: 'Z9' }] }, 'level'],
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
