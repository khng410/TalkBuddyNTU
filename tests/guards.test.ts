import { beforeAll, describe, expect, test, vi } from 'vitest';
import { requireAdmin, requireTutor, requireUser } from '@/lib/auth';
import { currentUserId } from '@/lib/session';
import { createUser, resetDb } from './helpers';

vi.mock('@/lib/session', () => ({ currentUserId: vi.fn() }));
const as = (id: string | null) => vi.mocked(currentUserId).mockResolvedValue(id);

describe('role guards', () => {
  beforeAll(resetDb);

  test('signed out is refused', async () => {
    as(null);
    await expect(requireUser()).rejects.toThrow('sign in');
  });

  test('returns the profile of the signed-in user', async () => {
    const user = await createUser({ fullName: 'Lan Tran' });
    as(user.id);
    expect(await requireUser()).toEqual(user);
  });

  test('deactivated user fails requireUser', async () => {
    as((await createUser({ isActive: false })).id);
    await expect(requireUser()).rejects.toThrow('deactivated');
  });

  test('only an approved tutor passes requireTutor', async () => {
    as((await createUser({ tutorStatus: 'pending' })).id);
    await expect(requireTutor()).rejects.toThrow('tutor');
    as((await createUser({ tutorStatus: 'approved' })).id);
    await expect(requireTutor()).resolves.toBeTruthy();
  });

  test('only an admin passes requireAdmin', async () => {
    as((await createUser()).id);
    await expect(requireAdmin()).rejects.toThrow('admin');
    as((await createUser({ adminLevel: 'owner' })).id);
    await expect(requireAdmin()).resolves.toBeTruthy();
  });
});
