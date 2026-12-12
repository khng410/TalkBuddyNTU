import { beforeAll, describe, expect, test } from 'vitest';
import { loadProfile } from '@/lib/auth';
import { applyAsTutor, setSuspended, setTutorStatus } from '@/lib/users';
import { createUser, resetDb } from './helpers';

describe('tutor approval', () => {
  beforeAll(resetDb);

  test('application becomes pending', async () => {
    const user = await createUser();
    await applyAsTutor(user.id);
    expect((await loadProfile(user.id)).tutorStatus).toBe('pending');
  });

  test('applying again does not undo an approval', async () => {
    const tutor = await createUser({ tutorStatus: 'approved' });
    await applyAsTutor(tutor.id);
    expect((await loadProfile(tutor.id)).tutorStatus).toBe('approved');
  });

  test('admin approves', async () => {
    const admin = await createUser({ adminLevel: 'owner' });
    const user = await createUser({ tutorStatus: 'pending' });
    await setTutorStatus(admin.id, user.id, 'approved');
    expect((await loadProfile(user.id)).tutorStatus).toBe('approved');
  });

  test('non-admin cannot approve or suspend', async () => {
    const [other, user] = [await createUser(), await createUser({ tutorStatus: 'pending' })];
    await expect(setTutorStatus(other.id, user.id, 'approved')).rejects.toThrow('admin');
    await expect(setSuspended(other.id, user.id, true)).rejects.toThrow('admin');
    expect((await loadProfile(user.id)).tutorStatus).toBe('pending');
  });

  test('admin suspends a user but not themselves', async () => {
    const admin = await createUser({ adminLevel: 'owner' });
    const user = await createUser();
    await setSuspended(admin.id, user.id, true);
    expect((await loadProfile(user.id)).suspended).toBe(true);
    await expect(setSuspended(admin.id, admin.id, true)).rejects.toThrow('yourself');
  });
});
