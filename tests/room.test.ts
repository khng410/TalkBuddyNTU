import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { handleEvent } from '@/lib/attendance';
import { loadProfile } from '@/lib/auth';
import { db } from '@/lib/db';
import { hostAction, joinToken } from '@/lib/livekit';
import { createMeeting } from '@/lib/meetings';
import { lowerHand, raiseHand, roomState } from '@/lib/room';
import { bookAndConfirm, createUser, inHours, meetingInput, resetDb, sql } from './helpers';

const room = vi.hoisted(() => ({
  createRoom: vi.fn(async () => {}),
  updateParticipant: vi.fn(async () => {}),
  mutePublishedTrack: vi.fn(async () => {}),
  listParticipants: vi.fn(async () => []),
  getParticipant: vi.fn(async () => ({
    // 2 = microphone, 1 = camera in LiveKit's TrackSource
    tracks: [
      { sid: 'TR_cam', source: 1 },
      { sid: 'TR_mic', source: 2 },
    ],
  })),
}));
vi.mock('livekit-server-sdk', async (original) => ({
  ...(await original<typeof import('livekit-server-sdk')>()),
  RoomServiceClient: vi.fn(function () {
    return room;
  }),
}));

async function setup() {
  const host = await createUser({ tutorStatus: 'approved' });
  const id = await createMeeting(host.id, meetingInput({ startsAt: inHours(1) }));
  const student = await createUser();
  await bookAndConfirm(student.id, id);
  await sql(`update meetings set starts_at = now(), status = 'live' where id = $1`, [id]);
  return { host: host.id, student: student.id, id };
}
const grant = async (userId: string, meetingId: string) => {
  const token = await joinToken(await loadProfile(userId), meetingId);
  return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).video as {
    canPublish: boolean;
    canPublishSources: string[];
  };
};
const seat = async (meetingId: string, userId: string) =>
  (await db().from('signups').select('hand_raised_at, mic_allowed, cam_blocked, spoke').eq('meeting_id', meetingId).eq('user_id', userId).single()).data!;

describe('room controls', () => {
  beforeAll(resetDb);
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('students start with a camera and no microphone, the tutor has both', async () => {
    const m = await setup();
    expect((await grant(m.student, m.id)).canPublishSources).toEqual(['camera']);
    expect((await grant(m.host, m.id)).canPublishSources).toEqual(['camera', 'microphone', 'screen_share', 'screen_share_audio']);
  });

  test('allowing adds the microphone, lowers the hand and records that they spoke', async () => {
    const m = await setup();
    await raiseHand(m.student, m.id);
    expect((await seat(m.id, m.student)).hand_raised_at).not.toBeNull();
    await hostAction(m.host, m.id, { type: 'allowMic', userId: m.student });
    expect(await seat(m.id, m.student)).toMatchObject({ hand_raised_at: null, mic_allowed: true, spoke: true });
    expect((await grant(m.student, m.id)).canPublishSources).toEqual(['camera', 'microphone']);
    expect(room.updateParticipant).toHaveBeenCalledWith(m.id, m.student, expect.anything());
  });

  test('mic off removes it from the permission and from a fresh token, and keeps the record', async () => {
    const m = await setup();
    await hostAction(m.host, m.id, { type: 'allowMic', userId: m.student });
    await hostAction(m.host, m.id, { type: 'micOff', userId: m.student });
    expect((await grant(m.student, m.id)).canPublishSources).toEqual(['camera']);
    expect(room.mutePublishedTrack).toHaveBeenCalledWith(m.id, m.student, 'TR_mic', true);
    expect((await seat(m.id, m.student)).spoke).toBe(true);
  });

  test('camera off blocks it until allowed again, and nothing left means no publishing at all', async () => {
    const m = await setup();
    await hostAction(m.host, m.id, { type: 'cameraOff', userId: m.student });
    expect(room.mutePublishedTrack).toHaveBeenCalledWith(m.id, m.student, 'TR_cam', true);
    // an empty list would mean "every source" to LiveKit
    expect(await grant(m.student, m.id)).toMatchObject({ canPublish: false, canPublishSources: [] });
    await hostAction(m.host, m.id, { type: 'allowCamera', userId: m.student });
    expect((await grant(m.student, m.id)).canPublishSources).toEqual(['camera']);
  });

  test('no host action ever unmutes a track', async () => {
    const m = await setup();
    for (const type of ['allowMic', 'declineHand', 'micOff', 'cameraOff', 'allowCamera'] as const) {
      await hostAction(m.host, m.id, { type, userId: m.student });
    }
    await hostAction(m.host, m.id, { type: 'screenShare', on: true });
    for (const call of room.mutePublishedTrack.mock.calls as unknown[][]) expect(call[3]).toBe(true);
  });

  test('screen sharing gives students no audio channel', async () => {
    const m = await setup();
    await hostAction(m.host, m.id, { type: 'screenShare', on: true });
    expect((await grant(m.student, m.id)).canPublishSources).toEqual(['camera', 'screen_share']);
  });

  test('only a confirmed student raises a hand, and only the tutor acts on students', async () => {
    const m = await setup();
    const other = await createUser();
    await expect(raiseHand(other.id, m.id)).rejects.toThrow('not in this class');
    await expect(roomState(other.id, m.id)).rejects.toThrow('not in this class');
    await expect(hostAction(m.student, m.id, { type: 'allowMic', userId: m.student })).rejects.toThrow('your meeting');
    await expect(hostAction(m.host, m.id, { type: 'allowMic', userId: other.id })).rejects.toThrow('not in this class');
    await raiseHand(m.student, m.id);
    await lowerHand(m.student, m.id);
    expect((await seat(m.id, m.student)).hand_raised_at).toBeNull();
  });

  test('the tutor sees every hand, a student only their own state', async () => {
    const m = await setup();
    await raiseHand(m.student, m.id);
    expect(await roomState(m.host, m.id)).toMatchObject({ host: true, students: [{ id: m.student, micAllowed: false, camBlocked: false }] });
    expect(await roomState(m.student, m.id)).toEqual({ host: false, handRaised: true, micAllowed: false, camBlocked: false });
  });

  test('joining with an old token has the stored permissions applied again', async () => {
    const m = await setup();
    await handleEvent({
      event: 'participant_joined',
      room: { name: m.id },
      createdAt: 1n,
      participant: { sid: `PA_${m.student}`, identity: m.student, joinedAt: BigInt(Math.floor(Date.now() / 1000)) },
    } as never);
    expect(room.updateParticipant).toHaveBeenCalledWith(m.id, m.student, {
      permission: expect.objectContaining({ canPublishSources: [1] }),
    });
  });
});
