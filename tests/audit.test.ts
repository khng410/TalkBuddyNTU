import { beforeAll, describe, expect, test, vi } from 'vitest';
import { requireAdmin, requireOwner } from '@/lib/auth';
import { log, searchLog } from '@/lib/audit';
import { db } from '@/lib/db';
import { createMeeting } from '@/lib/meetings';
import { currentUserId } from '@/lib/session';
import { updateSettings } from '@/lib/shop';
import { setAdminLevel, setSuspended, setTutorStatus } from '@/lib/users';
import { createUser, meetingInput, resetDb, sql } from './helpers';

vi.mock('@/lib/session', () => ({ currentUserId: vi.fn() }));

const owner = () => createUser({ adminLevel: 'owner' });
const moderator = () => createUser({ adminLevel: 'moderator' });
const level = async (id: string) => (await sql('select admin_level from profiles where id = $1', [id]))[0].admin_level;
const entries = (action: string) => sql('select * from audit where action = $1 order by id', [action]);

describe('admin levels', () => {
  beforeAll(resetDb);

  test('a moderator passes requireAdmin but not requireOwner', async () => {
    vi.mocked(currentUserId).mockResolvedValue((await moderator()).id);
    await expect(requireAdmin()).resolves.toBeTruthy();
    await expect(requireOwner()).rejects.toThrow('owner');
  });

  test('only an owner appoints admins', async () => {
    const [boss, mod, user] = [await owner(), await moderator(), await createUser()];
    await expect(setAdminLevel(mod.id, user.id, 'moderator')).rejects.toThrow('owner');
    await setAdminLevel(boss.id, user.id, 'moderator');
    expect(await level(user.id)).toBe('moderator');
  });

  test('moderator cannot suspend or remove the tutor role of an owner', async () => {
    const [boss, mod] = [await owner(), await moderator()];
    await expect(setSuspended(mod.id, boss.id, true)).rejects.toThrow('owner');
    await expect(setTutorStatus(mod.id, boss.id, 'none')).rejects.toThrow('owner');
  });

  test('nobody approves their own application', async () => {
    const boss = await owner();
    await expect(setTutorStatus(boss.id, boss.id, 'approved')).rejects.toThrow('own');
  });

  test('only an owner changes points and prices', async () => {
    const values = { studentPoints: 10, tutorPoints: 20, dailyCap: 2 };
    await expect(updateSettings((await moderator()).id, values)).rejects.toThrow('owner');
    await expect(updateSettings((await owner()).id, values)).resolves.toBeUndefined();
  });
});

describe('the last owner', () => {
  beforeAll(resetDb);

  test('cannot be demoted', async () => {
    const boss = await owner();
    await expect(setAdminLevel(boss.id, boss.id, 'none')).rejects.toThrow('last owner');
  });

  test('two owners demoting each other at once leave one', async () => {
    const [a, b] = [await owner(), await owner()];
    await sql(`update profiles set admin_level = 'none' where id not in ($1, $2)`, [a.id, b.id]);
    const results = await Promise.allSettled([setAdminLevel(a.id, b.id, 'none'), setAdminLevel(b.id, a.id, 'none')]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect((await sql(`select 1 from profiles where admin_level = 'owner'`)).length).toBe(1);
  });
});

describe('audit log', () => {
  beforeAll(resetDb);

  test('every admin change writes who, on whom, and the old and new value', async () => {
    const [boss, user] = [await owner(), await createUser({ tutorStatus: 'pending' })];
    await setTutorStatus(boss.id, user.id, 'approved');
    expect(await entries('tutor.status')).toMatchObject([
      { actor_id: boss.id, subject_id: user.id, old: 'pending', new: 'approved', owner_only: false },
    ]);
    await updateSettings(boss.id, { studentPoints: 15, tutorPoints: 20, dailyCap: 2 });
    const [change] = await entries('settings.change');
    expect(change).toMatchObject({ old: { student_points: 10 }, new: { student_points: 15 }, owner_only: true });
  });

  test('removing approval cancels the meetings in the same step', async () => {
    const [boss, tutor] = [await owner(), await createUser({ tutorStatus: 'approved' })];
    const id = await createMeeting(tutor.id, meetingInput());
    await setTutorStatus(boss.id, tutor.id, 'none');
    expect((await db().from('meetings').select('status').eq('id', id).single()).data!.status).toBe('cancelled');
  });

  test('rows cannot be updated or deleted', async () => {
    await log({ actorId: (await createUser()).id, action: 'test.entry' });
    await expect(sql('update audit set action = $1', ['x'])).rejects.toThrow('append-only');
    await expect(sql('delete from audit')).rejects.toThrow('append-only');
  });

  test('moderators do not see owner actions, owners see everything, others nothing', async () => {
    const [boss, mod, user] = [await owner(), await moderator(), await createUser()];
    await setAdminLevel(boss.id, user.id, 'moderator');
    const actions = async (viewer: string) => (await searchLog(viewer, { personId: user.id })).map((e) => e.action);
    expect(await actions(boss.id)).toContain('admin.level');
    expect(await actions(mod.id)).not.toContain('admin.level');
    await expect(searchLog((await createUser()).id, {})).rejects.toThrow('admin');
  });
});
