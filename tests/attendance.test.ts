import { createHash, randomUUID } from 'node:crypto';
import { AccessToken, type WebhookEvent } from 'livekit-server-sdk';
import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { POST } from '@/app/api/livekit/webhook/route';
import { handleEvent } from '@/lib/attendance';
import { db } from '@/lib/db';
import { createMeeting, removeStudent } from '@/lib/meetings';
import { createUser, meetingInput, resetDb, bookAndConfirm } from './helpers';

const room = vi.hoisted(() => ({ removeParticipant: vi.fn(async () => {}), updateParticipant: vi.fn(async () => {}) }));
vi.mock('livekit-server-sdk', async (original) => ({
  ...(await original<typeof import('livekit-server-sdk')>()),
  RoomServiceClient: vi.fn(function () {
    return room;
  }),
}));

const T = 1_800_000_000; // seconds

const event = (name: string, meetingId: string, userId: string, sid: string, at: number) =>
  ({
    event: name,
    room: { name: meetingId },
    participant: { sid, identity: userId, joinedAt: BigInt(T), joinedAtMs: 0n },
    createdAt: BigInt(at),
  }) as unknown as WebhookEvent;

async function setup() {
  const tutor = await createUser({ tutorStatus: 'approved' });
  const student = await createUser();
  const id = await createMeeting(tutor.id, meetingInput());
  await bookAndConfirm(student.id, id);
  return { tutor, student, id, sid: `PA_${randomUUID()}` };
}

const rows = async (meetingId: string) =>
  (await db().from('attendance').select('participant_sid, user_id, joined_at, left_at').eq('meeting_id', meetingId)).data!.map((r) => ({
    ...r,
    joined_at: r.joined_at && Date.parse(r.joined_at) / 1000,
    left_at: r.left_at && Date.parse(r.left_at) / 1000,
  }));
const status = async (id: string) => (await db().from('meetings').select('status').eq('id', id).single()).data!.status;

describe('attendance webhooks', () => {
  beforeAll(resetDb);
  beforeEach(() => vi.clearAllMocks());

  test('join then leave writes one row with both times', async () => {
    const { student, id, sid } = await setup();
    await handleEvent(event('participant_joined', id, student.id, sid, T));
    await handleEvent(event('participant_left', id, student.id, sid, T + 600));
    expect(await rows(id)).toEqual([{ participant_sid: sid, user_id: student.id, joined_at: T, left_at: T + 600 }]);
  });

  test('duplicates and leave-before-join give the same row', async () => {
    const { student, id, sid } = await setup();
    const left = event('participant_left', id, student.id, sid, T + 600);
    const joined = event('participant_joined', id, student.id, sid, T);
    for (const e of [left, joined, left, joined]) await handleEvent(e);
    expect(await rows(id)).toEqual([{ participant_sid: sid, user_id: student.id, joined_at: T, left_at: T + 600 }]);
  });

  test('join by a removed user disconnects them and writes no row, even when they then leave', async () => {
    const { tutor, student, id, sid } = await setup();
    await removeStudent(tutor.id, id, student.id);
    await handleEvent(event('participant_joined', id, student.id, sid, T));
    await handleEvent(event('participant_left', id, student.id, sid, T + 5));
    expect(room.removeParticipant).toHaveBeenCalledExactlyOnceWith(id, student.id);
    expect(await rows(id)).toEqual([]);
  });

  test('a removed user who was already inside still gets their leave time recorded', async () => {
    const { tutor, student, id, sid } = await setup();
    await handleEvent(event('participant_joined', id, student.id, sid, T));
    await removeStudent(tutor.id, id, student.id);
    await handleEvent(event('participant_left', id, student.id, sid, T + 60));
    expect((await rows(id))[0].left_at).toBe(T + 60);
  });

  test('blocked, never signed up, and finished meetings are disconnected', async () => {
    const { tutor, student, id } = await setup();
    await handleEvent(event('participant_joined', id, (await createUser()).id, 'PA_stranger', T));
    await db().from('blocks').insert({ tutor_id: tutor.id, student_id: student.id });
    await handleEvent(event('participant_joined', id, student.id, 'PA_blocked', T));
    await db().from('meetings').update({ status: 'ended' }).eq('id', id);
    await handleEvent(event('participant_joined', id, tutor.id, 'PA_late', T));
    expect(room.removeParticipant).toHaveBeenCalledTimes(3);
    expect(await rows(id)).toEqual([]);
  });

  test('first tutor join sets the meeting live; a student join does not', async () => {
    const { tutor, student, id, sid } = await setup();
    await handleEvent(event('participant_joined', id, student.id, sid, T));
    expect(await status(id)).toBe('scheduled');
    await handleEvent(event('participant_joined', id, tutor.id, `${sid}t`, T));
    expect(await status(id)).toBe('live');
  });

  test('events for unknown rooms and non-user participants are ignored', async () => {
    const { id } = await setup();
    await handleEvent(event('participant_joined', 'some-other-room', randomUUID(), 'PA_x', T));
    await handleEvent(event('participant_joined', id, 'EG_recorder', 'PA_y', T));
    expect(await rows(id)).toEqual([]);
  });
});

describe('webhook route', () => {
  const body = JSON.stringify({ event: 'room_started', room: { name: 'x' } });
  const post = (authorization: string) =>
    POST(new Request('http://test/api/livekit/webhook', { method: 'POST', body, headers: { authorization } }));

  test('bad signature returns 401', async () => {
    expect((await post('nonsense')).status).toBe(401);
  });

  test('a correctly signed event returns 200', async () => {
    const token = new AccessToken(process.env.LIVEKIT_API_KEY, process.env.LIVEKIT_API_SECRET);
    token.sha256 = createHash('sha256').update(body).digest('base64');
    expect((await post(await token.toJwt())).status).toBe(200);
  });
});
