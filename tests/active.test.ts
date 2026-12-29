import { beforeAll, describe, expect, test, vi } from 'vitest';
import { handleEvent } from '@/lib/attendance';
import { loadProfile, requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { joinToken } from '@/lib/room-access';
import { createMeeting } from '@/lib/meetings';
import { currentUserId } from '@/lib/session';
import { setActive } from '@/lib/users';
import { createUser, inHours, meetingInput, resetDb, sql, bookAndConfirm } from './helpers';

const room = vi.hoisted(() => ({ createRoom: vi.fn(async () => {}), removeParticipant: vi.fn(async () => {}) }));
vi.mock('livekit-server-sdk', async (original) => ({
  ...(await original<typeof import('livekit-server-sdk')>()),
  RoomServiceClient: vi.fn(function () {
    return room;
  }),
}));
vi.mock('@/lib/session', () => ({ currentUserId: vi.fn() }));

const owner = () => createUser({ adminLevel: 'owner' });
const tutor = () => createUser({ tutorStatus: 'approved' });
const meetingStatus = async (id: string) => (await db().from('meetings').select('status').eq('id', id).single()).data!.status;
const seats = async (userId: string) => (await db().from('signups').select('meeting_id').eq('user_id', userId).eq('status', 'joined')).data!;

describe('active and deactivated accounts', () => {
  beforeAll(resetDb);

  test('only an admin changes it, and a deactivated account cannot use the site', async () => {
    const [mod, user, other] = [await createUser({ adminLevel: 'moderator' }), await createUser(), await createUser()];
    await expect(setActive(other.id, user.id, false)).rejects.toThrow('admin');
    await setActive(mod.id, user.id, false);
    vi.mocked(currentUserId).mockResolvedValue(user.id);
    await expect(requireUser()).rejects.toThrow('deactivated');
    await expect(setActive(user.id, user.id, true)).rejects.toThrow('admin');
    await setActive(mod.id, user.id, true);
    await expect(requireUser()).resolves.toBeTruthy();
  });

  test('a deactivated admin cannot reactivate themselves, and nobody deactivates themselves', async () => {
    const [a, b] = [await owner(), await owner()];
    await expect(setActive(a.id, a.id, false)).rejects.toThrow('yourself');
    await setActive(a.id, b.id, false);
    await expect(setActive(b.id, b.id, true)).rejects.toThrow('admin');
  });

  test('a moderator cannot deactivate an owner', async () => {
    const [mod, boss] = [await createUser({ adminLevel: 'moderator' }), await owner()];
    await expect(setActive(mod.id, boss.id, false)).rejects.toThrow('owner');
  });

  test('two owners deactivating each other at once leave one active', async () => {
    const [a, b] = [await owner(), await owner()];
    await sql(`update profiles set admin_level = 'none' where id not in ($1, $2)`, [a.id, b.id]);
    const results = await Promise.allSettled([setActive(a.id, b.id, false), setActive(b.id, a.id, false)]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
  });

  test('future bookings are released, hosted meetings cancelled, points kept', async () => {
    const [boss, host, student, otherHost] = [await owner(), await tutor(), await createUser(), await tutor()];
    const hosted = await createMeeting(host.id, meetingInput());
    const booked = await createMeeting(otherHost.id, meetingInput());
    await bookAndConfirm(student.id, booked);
    await db().from('ledger').insert({ user_id: student.id, role: 'student', amount: 10, kind: 'correction' });
    await setActive(boss.id, student.id, false);
    await setActive(boss.id, host.id, false);
    expect(await seats(student.id)).toEqual([]);
    expect(await meetingStatus(hosted)).toBe('cancelled');
    expect((await db().from('ledger').select('amount').eq('user_id', student.id)).data).toEqual([{ amount: 10 }]);
  });

  test('a deactivated account cannot join a room by token or webhook', async () => {
    const [boss, host, student] = [await owner(), await tutor(), await createUser()];
    const id = await createMeeting(host.id, meetingInput({ startsAt: inHours(1) }));
    await bookAndConfirm(student.id, id);
    await sql(`update meetings set starts_at = now(), status = 'live' where id = $1`, [id]);
    await setActive(boss.id, student.id, false);
    expect(room.removeParticipant).toHaveBeenCalledWith(id, student.id);
    await expect(joinToken(await loadProfile(student.id), id)).rejects.toThrow('deactivated');
    await handleEvent({ event: 'participant_joined', room: { name: id }, createdAt: 1n, participant: { sid: 'PA_off', identity: student.id, joinedAt: 1n } } as never);
    expect((await db().from('attendance').select('*').eq('meeting_id', id)).data).toEqual([]);
  });
});
