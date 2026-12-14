import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { POST } from '@/app/api/cron/close-meetings/route';
import { searchLog } from '@/lib/audit';
import { cancelByAdmin, cancelForTurnout, cancelLate, turnout } from '@/lib/cancel';
import { db } from '@/lib/db';
import { confirmCheating, fileReport, liftBlock, myWarnings } from '@/lib/integrity';
import { sendPendingMail } from '@/lib/mail';
import { createMeeting } from '@/lib/meetings';
import { currentUserId } from '@/lib/session';
import { setActive, setAdminLevel } from '@/lib/users';
import { signedIn } from '@/lib/web';
import { bookAndConfirm, createUser, inHours, meetingInput, resetDb, sql } from './helpers';

const room = vi.hoisted(() => ({
  listParticipants: vi.fn(async (): Promise<unknown[]> => []),
  deleteRoom: vi.fn(async () => {}),
  removeParticipant: vi.fn(async () => {}),
}));
vi.mock('livekit-server-sdk', async (original) => ({
  ...(await original<typeof import('livekit-server-sdk')>()),
  RoomServiceClient: vi.fn(function () {
    return room;
  }),
}));
vi.mock('@/lib/session', () => ({ currentUserId: vi.fn() }));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((to: string) => {
    throw new Error(`redirect ${to}`);
  }),
}));

const owner = () => createUser({ adminLevel: 'owner' });
async function setup(students = 3) {
  const host = await createUser({ tutorStatus: 'approved' });
  const id = await createMeeting(host.id, meetingInput({ startsAt: inHours(100), seats: 7 }));
  const booked = [];
  for (let i = 0; i < students; i++) {
    const s = await createUser();
    await bookAndConfirm(s.id, id);
    booked.push(s.id);
  }
  return { host: host.id, id, students: booked };
}
/** Moves the start, keeping every booking as made before it. */
async function startsIn(id: string, interval: string) {
  await sql(`update meetings set starts_at = now() + $2::interval where id = $1`, [id, interval]);
  await sql(`update signups set confirmed_at = now() - interval '1 day' where meeting_id = $1`, [id]);
}
const flagged = async (id: string) => (await db().from('flags').select('user_id').eq('meeting_id', id)).data!.map((f) => f.user_id);

describe('a cancelled class stops', () => {
  beforeAll(resetDb);
  beforeEach(() => {
    vi.clearAllMocks();
    room.listParticipants.mockResolvedValue([]);
  });

  test('cancelling a running class closes its video room', async () => {
    const m = await setup();
    await sql(`update meetings set status = 'live', starts_at = now() where id = $1`, [m.id]);
    await cancelByAdmin((await owner()).id, m.id, 'Room rules');
    expect(room.deleteRoom).toHaveBeenCalledWith(m.id);
    const late = await setup();
    await startsIn(late.id, '-16 minutes');
    await cancelLate(new Date());
    expect(room.deleteRoom).toHaveBeenCalledWith(late.id);
  });

  test('the cron closes rooms of classes cancelled some other way', async () => {
    const m = await setup();
    await startsIn(m.id, '5 minutes');
    await setActive((await owner()).id, m.host, false);
    await POST(new Request('http://test', { method: 'POST', headers: { authorization: `Bearer ${process.env.CRON_SECRET}` } }));
    expect(room.deleteRoom).toHaveBeenCalledWith(m.id);
  });
});

describe('fair no-show flags', () => {
  beforeAll(resetDb);
  beforeEach(() => {
    vi.clearAllMocks();
    room.listParticipants.mockResolvedValue([]);
  });

  test('someone who booked after minute 15 is neither counted nor flagged', async () => {
    const m = await setup();
    await startsIn(m.id, '-20 minutes');
    const late = await createUser();
    await bookAndConfirm(late.id, m.id);
    expect((await turnout(m.id)).absent.map((a) => a.id)).not.toContain(late.id);
    await expect(cancelForTurnout(m.host, m.id, 'Too few', [late.id])).rejects.toThrow('booked');
    expect(await flagged(m.id)).toEqual([]);
  });

  test('a student the video server saw in time is not absent although no webhook arrived', async () => {
    const m = await setup();
    await startsIn(m.id, '-20 minutes');
    const joinedAt = BigInt(Math.floor(Date.now() / 1000) - 10 * 60);
    room.listParticipants.mockResolvedValue([{ sid: 'PA_seen', identity: m.students[0], joinedAt }]);
    expect((await turnout(m.id)).absent.map((a) => a.id)).not.toContain(m.students[0]);
    await expect(cancelForTurnout(m.host, m.id, 'Too few', [m.students[0]])).rejects.toThrow('did arrive');
    expect(await flagged(m.id)).toEqual([]);
  });

  test('when the video server cannot be asked, turnout cannot be judged', async () => {
    const m = await setup();
    await startsIn(m.id, '-20 minutes');
    room.listParticipants.mockImplementation(async () => {
      throw new Error('unreachable');
    });
    expect((await turnout(m.id)).allowed).toBe(false);
    await expect(cancelForTurnout(m.host, m.id, 'Too few', [m.students[0]])).rejects.toThrow('video server');
    expect(await flagged(m.id)).toEqual([]);
  });
});

/** A finished class with a report against its first student, ready to confirm. */
async function reported(student: string) {
  const tutor = (await createUser({ tutorStatus: 'approved' })).id;
  const id = await createMeeting(tutor, meetingInput());
  await bookAndConfirm(student, id);
  const [{ id: line }] = await sql(`insert into chat (meeting_id, user_id, text) values ($1, $2, 'x') returning id`, [id, student]);
  return fileReport(tutor, id, student, 'Cheated', { chatIds: [Number(line)] });
}
const blockedUntil = async (id: string) => (await sql('select blocked_until from profiles where id = $1', [id]))[0].blocked_until;

describe('warnings, blocks and appeals', () => {
  beforeAll(resetDb);

  test('a third warning blocks even while the account is deactivated', async () => {
    const [admin, user] = [await owner(), (await createUser()).id];
    const reports = [await reported(user), await reported(user), await reported(user)];
    await setActive(admin.id, user, false);
    for (const report of reports) await confirmCheating(admin.id, report, 'Proven');
    expect(await blockedUntil(user)).not.toBeNull();
  });

  test('the warning email holds a full link, and the person can list their warnings', async () => {
    const [admin, user] = [await owner(), (await createUser()).id];
    await confirmCheating(admin.id, await reported(user), 'Proven');
    const [warning] = await myWarnings(user);
    expect(warning).toMatchObject({ reason: 'Proven', removed_at: null });
    expect(await myWarnings(admin.id)).toEqual([]);
    const sent: string[] = [];
    const real = globalThis.fetch;
    vi.stubEnv('MAIL_DEV_URL', 'http://mail.test');
    vi.stubEnv('SITE_URL', 'https://talk.example');
    vi.stubGlobal('fetch', async (url: RequestInfo | URL, init?: RequestInit) => {
      if (!String(url).startsWith('http://mail.test')) return real(url, init);
      sent.push(JSON.parse(String(init!.body)).Text);
      return new Response('ok');
    });
    await sendPendingMail();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    expect(sent.join()).toContain(`https://talk.example/appeal/${warning.id}`);
  });

  test('a blocked person who signs in is taken to their warnings', async () => {
    const user = (await createUser()).id;
    await sql(`update profiles set blocked_until = now() + interval '1 year' where id = $1`, [user]);
    vi.mocked(currentUserId).mockResolvedValue(user);
    await expect(signedIn()).rejects.toThrow('redirect /appeal');
  });

  test('a blocked owner does not count as a remaining owner', async () => {
    await sql(`update profiles set admin_level = 'none'`);
    const [a, b] = [await owner(), await owner()];
    await sql(`update profiles set blocked_until = now() + interval '1 year' where id = $1`, [b.id]);
    await expect(setAdminLevel(a.id, a.id, 'none')).rejects.toThrow('last owner');
  });

  test('moderators do not see that an owner lifted a block', async () => {
    const [admin, user] = [await owner(), (await createUser()).id];
    await liftBlock(admin.id, user, 'Letter received');
    const mod = await createUser({ adminLevel: 'moderator' });
    expect((await searchLog(mod.id, { personId: user })).map((e) => e.action)).not.toContain('account.unblock');
    expect((await searchLog(admin.id, { personId: user })).map((e) => e.action)).toContain('account.unblock');
  });
});
