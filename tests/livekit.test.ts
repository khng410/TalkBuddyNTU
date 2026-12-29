import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { db } from '@/lib/db';
import { hostAction } from '@/lib/host-actions';
import { joinToken } from '@/lib/room-access';
import { createMeeting, removeStudent } from '@/lib/meetings';
import { cancelByTutor } from '@/lib/cancel';
import { createUser, inHours, meetingInput, resetDb, sql, bookAndConfirm } from './helpers';

const room = vi.hoisted(() => ({
  createRoom: vi.fn(async (): Promise<unknown> => undefined),
  deleteRoom: vi.fn(async (): Promise<unknown> => undefined),
  removeParticipant: vi.fn(async (): Promise<unknown> => undefined),
  getParticipant: vi.fn(async (): Promise<unknown> => undefined),
  listParticipants: vi.fn(async () => [] as { identity: string }[]),
  mutePublishedTrack: vi.fn(async (): Promise<unknown> => undefined),
  updateParticipant: vi.fn(async (): Promise<unknown> => undefined),
}));
vi.mock('livekit-server-sdk', async (original) => ({
  ...(await original<typeof import('livekit-server-sdk')>()),
  RoomServiceClient: vi.fn(function () {
    return room;
  }),
}));

const grant = (jwt: string) => JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url').toString());

/** A meeting that is open for joining right now, with one signed-up student. */
async function openMeeting() {
  const tutor = await createUser({ tutorStatus: 'approved' });
  const student = await createUser({ fullName: 'Minh Le' });
  const id = await createMeeting(tutor.id, meetingInput({ startsAt: inHours(1) }));
  await bookAndConfirm(student.id, id);
  await sql(`update meetings set starts_at = now() where id = $1`, [id]);
  return { tutor, student, id };
}

describe('join token', () => {
  beforeAll(resetDb);

  test('signed-up student and the tutor get a token for that room', async () => {
    const { tutor, student, id } = await openMeeting();
    const claims = grant(await joinToken(student, id));
    expect(claims).toMatchObject({ sub: student.id, name: 'Minh Le', video: { roomJoin: true, room: id } });
    expect(grant(await joinToken(tutor, id)).sub).toBe(tutor.id);
    expect(room.createRoom).toHaveBeenCalledWith(expect.objectContaining({ name: id, maxParticipants: 8 }));
  });

  test('no sign-up, removed, deactivated, blocked, ended or cancelled: refused', async () => {
    const { tutor, student, id } = await openMeeting();
    await expect(joinToken(await createUser(), id)).rejects.toThrow('not signed up');
    await expect(joinToken({ ...student, isActive: false }, id)).rejects.toThrow('deactivated');
    await db().from('blocks').insert({ tutor_id: tutor.id, student_id: student.id });
    await expect(joinToken(student, id)).rejects.toThrow('cannot join');
    await db().from('blocks').delete().eq('student_id', student.id);
    await removeStudent(tutor.id, id, student.id);
    await expect(joinToken(student, id)).rejects.toThrow('not signed up');
    await db().from('meetings').update({ status: 'ended' }).eq('id', id);
    await expect(joinToken(tutor, id)).rejects.toThrow('closed');
    const other = await openMeeting();
    await cancelByTutor(other.tutor.id, other.id, 'Sick');
    await expect(joinToken(other.student, other.id)).rejects.toThrow('closed');
  });

  test('the room opens 10 minutes before the start and not earlier', async () => {
    const { student, id } = await openMeeting();
    await sql(`update meetings set starts_at = now() + interval '11 minutes' where id = $1`, [id]);
    await expect(joinToken(student, id)).rejects.toThrow('10 minutes');
    await sql(`update meetings set starts_at = now() + interval '9 minutes' where id = $1`, [id]);
    await expect(joinToken(student, id)).resolves.toBeTruthy();
  });

  test('the room is closed 60 minutes after the tutor joined', async () => {
    const { tutor, student, id } = await openMeeting();
    await sql(`update meetings set starts_at = now() - interval '61 minutes' where id = $1`, [id]);
    await sql(
      `insert into attendance (participant_sid, meeting_id, user_id, joined_at) values ($1, $2, $3, now() - interval '61 minutes')`,
      [`PA_${id}`, id, tutor.id],
    );
    await expect(joinToken(student, id)).rejects.toThrow('closed');
  });

  test('locked room refuses a new joiner and readmits someone who already attended', async () => {
    const { student, id } = await openMeeting();
    await db().from('meetings').update({ locked: true }).eq('id', id);
    await expect(joinToken(student, id)).rejects.toThrow('locked');
    await sql(`insert into attendance (participant_sid, meeting_id, user_id, joined_at) values ($1, $2, $3, now())`, [
      `PA_${student.id}`,
      id,
      student.id,
    ]);
    await expect(joinToken(student, id)).resolves.toBeTruthy();
  });

  test('students cannot share their screen unless the tutor allows it', async () => {
    const { tutor, student, id } = await openMeeting();
    const sources = async (user: typeof student) => grant(await joinToken(user, id)).video.canPublishSources;
    expect(await sources(student)).toEqual(['camera', 'microphone']);
    expect(await sources(tutor)).toContain('screen_share');
    await hostAction(tutor.id, id, { type: 'screenShare', on: true });
    expect(await sources(student)).toContain('screen_share');
  });
});

describe('host actions', () => {
  beforeAll(resetDb);
  beforeEach(() => vi.clearAllMocks());

  test('non-owner host action rejected', async () => {
    const { student, id } = await openMeeting();
    await expect(hostAction(student.id, id, { type: 'end' })).rejects.toThrow('your class');
    expect(room.deleteRoom).not.toHaveBeenCalled();
  });

  test('remove marks the sign-up removed and disconnects the student', async () => {
    const { tutor, student, id } = await openMeeting();
    await hostAction(tutor.id, id, { type: 'remove', userId: student.id });
    const { data } = await db().from('signups').select('status').eq('meeting_id', id).single();
    expect(data!.status).toBe('removed');
    expect(room.removeParticipant).toHaveBeenCalledWith(id, student.id);
  });

  test('removing someone who is not in the room still works', async () => {
    const { tutor, student, id } = await openMeeting();
    room.removeParticipant.mockRejectedValueOnce(Object.assign(new Error('gone'), { code: 'not_found' }));
    await expect(hostAction(tutor.id, id, { type: 'remove', userId: student.id })).resolves.toBeUndefined();
  });

  test('mic off silences only the microphone', async () => {
    const { tutor, student, id } = await openMeeting();
    const { TrackSource } = await import('livekit-server-sdk');
    room.getParticipant.mockResolvedValueOnce({
      tracks: [
        { sid: 'TR_mic', source: TrackSource.MICROPHONE },
        { sid: 'TR_cam', source: TrackSource.CAMERA },
      ],
    });
    await hostAction(tutor.id, id, { type: 'micOff', userId: student.id });
    expect(room.mutePublishedTrack).toHaveBeenCalledExactlyOnceWith(id, student.id, 'TR_mic', true);
  });

  test('lock is stored, and end deletes the room and closes the meeting', async () => {
    const { tutor, id } = await openMeeting();
    await hostAction(tutor.id, id, { type: 'lock', on: true });
    await hostAction(tutor.id, id, { type: 'end' });
    const { data } = await db().from('meetings').select('locked, status').eq('id', id).single();
    expect(data).toEqual({ locked: true, status: 'ended' });
    expect(room.deleteRoom).toHaveBeenCalledWith(id);
  });
});
