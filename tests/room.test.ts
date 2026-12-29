import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { handleEvent } from '@/lib/attendance';
import { loadProfile } from '@/lib/auth';
import { CARDS } from '@/lib/cards';
import { db } from '@/lib/db';
import { hostAction } from '@/lib/host-actions';
import { joinToken } from '@/lib/room-access';
import { book, createMeeting } from '@/lib/meetings';
import { clearCard, newCard, nextSpeaker, raiseHand, lowerHand, roomState, signTurn } from '@/lib/room';
import { bookAndConfirm, createUser, inHours, meetingInput, resetDb, sql } from './helpers';

const room = vi.hoisted(() => ({
  createRoom: vi.fn(async () => {}),
  updateParticipant: vi.fn(async () => {}),
  removeParticipant: vi.fn(async () => {}),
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
  (await db().from('signups').select('hand_raised_at, mic_allowed, cam_blocked').eq('meeting_id', meetingId).eq('user_id', userId).single()).data!;

describe('room controls', () => {
  beforeAll(resetDb);
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('a removed student can be let back in, with the mic and camera the class has now', async () => {
    const m = await setup();
    await hostAction(m.host, m.id, { type: 'remove', userId: m.student });
    expect(await roomState(m.host, m.id)).toMatchObject({ students: [], removed: [{ id: m.student }] });
    await hostAction(m.host, m.id, { type: 'micAll', on: false });
    await hostAction(m.host, m.id, { type: 'restore', userId: m.student });
    expect((await grant(m.student, m.id)).canPublishSources).toEqual(['camera']);
    expect(await roomState(m.host, m.id)).toMatchObject({ students: [{ id: m.student }], removed: [] });
    await expect(hostAction(m.host, m.id, { type: 'restore', userId: m.student })).rejects.toThrow('was not removed');
  });

  test('letting back in is refused when the seat was taken or the tutor blocked them', async () => {
    const m = await setup();
    await hostAction(m.host, m.id, { type: 'remove', userId: m.student });
    await sql(`update meetings set seats = 3 where id = $1`, [m.id]);
    for (let i = 0; i < 3; i++) await bookAndConfirm((await createUser()).id, m.id);
    await expect(hostAction(m.host, m.id, { type: 'restore', userId: m.student })).rejects.toThrow('full');
    await sql(`update meetings set seats = 7 where id = $1`, [m.id]);
    await sql(`insert into blocks (tutor_id, student_id) values ($1, $2)`, [m.host, m.student]);
    await expect(hostAction(m.host, m.id, { type: 'restore', userId: m.student })).rejects.toThrow('Unblock');
  });

  test('students start with a camera and a microphone', async () => {
    const m = await setup();
    expect((await grant(m.student, m.id)).canPublishSources).toEqual(['camera', 'microphone']);
    expect((await grant(m.host, m.id)).canPublishSources).toEqual(['camera', 'microphone', 'screen_share', 'screen_share_audio']);
  });

  test('mic off removes it from the permission and a fresh token; allowing again leaves the hand raised', async () => {
    const m = await setup();
    await hostAction(m.host, m.id, { type: 'micOff', userId: m.student });
    expect((await grant(m.student, m.id)).canPublishSources).toEqual(['camera']);
    expect(room.mutePublishedTrack).toHaveBeenCalledWith(m.id, m.student, 'TR_mic', true);
    await raiseHand(m.student, m.id);
    await hostAction(m.host, m.id, { type: 'allowMic', userId: m.student });
    expect((await seat(m.id, m.student)).hand_raised_at).not.toBeNull();
    expect((await grant(m.student, m.id)).canPublishSources).toEqual(['camera', 'microphone']);
    expect(room.updateParticipant).toHaveBeenCalledWith(m.id, m.student, expect.anything());
  });

  test('all mics and all cameras reach every booked student, present or not', async () => {
    const m = await setup();
    const late = await createUser();
    await bookAndConfirm(late.id, m.id);
    room.listParticipants.mockResolvedValue([{ identity: m.host }, { identity: m.student }] as never);
    await hostAction(m.host, m.id, { type: 'micAll', on: false });
    await hostAction(m.host, m.id, { type: 'cameraAll', on: false });
    for (const id of [m.student, late.id]) expect(await seat(m.id, id)).toMatchObject({ mic_allowed: false, cam_blocked: true });
    expect(room.mutePublishedTrack.mock.calls.map((c: unknown[]) => c.slice(1))).toEqual([
      [m.student, 'TR_mic', true],
      [m.student, 'TR_cam', true],
    ]);
    room.mutePublishedTrack.mockClear();
    await hostAction(m.host, m.id, { type: 'micAll', on: true });
    await hostAction(m.host, m.id, { type: 'cameraAll', on: true });
    for (const id of [m.student, late.id]) expect(await seat(m.id, id)).toMatchObject({ mic_allowed: true, cam_blocked: false });
    expect(room.mutePublishedTrack).not.toHaveBeenCalled();
    room.listParticipants.mockResolvedValue([]);
  });

  test('a seat booked after "all off" starts off, and "allow all" ends that', async () => {
    const m = await setup();
    const early = await createUser();
    await book(early.id, m.id); // held, not yet confirmed
    await hostAction(m.host, m.id, { type: 'micAll', on: false });
    await hostAction(m.host, m.id, { type: 'cameraAll', on: false });
    const late = await createUser();
    await bookAndConfirm(late.id, m.id);
    for (const id of [early.id, late.id]) expect(await seat(m.id, id)).toMatchObject({ mic_allowed: false, cam_blocked: true });
    await hostAction(m.host, m.id, { type: 'micAll', on: true });
    await hostAction(m.host, m.id, { type: 'cameraAll', on: true });
    const after = await createUser();
    await bookAndConfirm(after.id, m.id);
    for (const id of [early.id, late.id, after.id]) expect(await seat(m.id, id)).toMatchObject({ mic_allowed: true, cam_blocked: false });
  });

  test('camera off blocks it until allowed again, and nothing left means no publishing at all', async () => {
    const m = await setup();
    await hostAction(m.host, m.id, { type: 'cameraOff', userId: m.student });
    expect(room.mutePublishedTrack).toHaveBeenCalledWith(m.id, m.student, 'TR_cam', true);
    // an empty list would mean "every source" to LiveKit
    await hostAction(m.host, m.id, { type: 'micOff', userId: m.student });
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
    expect((await grant(m.student, m.id)).canPublishSources).toEqual(['camera', 'microphone', 'screen_share']);
  });

  test('only a confirmed student raises a hand, and only the tutor acts on students', async () => {
    const m = await setup();
    const other = await createUser();
    await expect(raiseHand(other.id, m.id)).rejects.toThrow('not in this class');
    await expect(roomState(other.id, m.id)).rejects.toThrow('not in this class');
    await expect(hostAction(m.student, m.id, { type: 'allowMic', userId: m.student })).rejects.toThrow('your class');
    await expect(hostAction(m.host, m.id, { type: 'allowMic', userId: other.id })).rejects.toThrow('not in this class');
    await raiseHand(m.student, m.id);
    await lowerHand(m.student, m.id);
    expect((await seat(m.id, m.student)).hand_raised_at).toBeNull();
  });

  test("the tutor's list has raised hands on top, the longest waiting first", async () => {
    const m = await setup();
    // names in the opposite order to the hands, so that sorting by name cannot pass
    const first = await createUser({ fullName: 'Zed' });
    const second = await createUser({ fullName: 'Yen' });
    const quiet = await createUser({ fullName: 'Amy' });
    for (const s of [first, second, quiet]) await bookAndConfirm(s.id, m.id);
    await raiseHand(first.id, m.id);
    await new Promise((r) => setTimeout(r, 5));
    await raiseHand(second.id, m.id);
    const state = await roomState(m.host, m.id);
    expect(state.host && state.students.map((s) => s.name)).toEqual(['Zed', 'Yen', 'Amy', 'Test User']);
  });

  test('the tutor sees every hand, a student only their own state', async () => {
    const m = await setup();
    await raiseHand(m.student, m.id);
    expect(await roomState(m.host, m.id)).toMatchObject({ host: true, students: [{ id: m.student, micAllowed: true, camBlocked: false }] });
    expect(await roomState(m.student, m.id)).toEqual({ host: false, handRaised: true, micAllowed: true, camBlocked: false, card: null, speaker: null, yourTurn: false, helpAsked: false });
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
      permission: expect.objectContaining({ canPublishSources: [1, 2] }),
    });
  });
});

describe('speaking cards', () => {
  beforeAll(resetDb);

  test("a ready card or the tutor's own question reaches the students, and clearing removes it", async () => {
    const m = await setup();
    await newCard(m.host, m.id);
    const drawn = await roomState(m.student, m.id);
    expect(drawn.card?.question).toBeTruthy();
    expect(drawn.card?.starters.length).toBeGreaterThanOrEqual(2);
    await nextSpeaker(m.host, m.id, [m.student]);
    await newCard(m.host, m.id);
    const redrawn = await roomState(m.student, m.id);
    expect(redrawn.card?.question).not.toBe(drawn.card?.question);
    expect(redrawn).toMatchObject({ yourTurn: true });
    await newCard(m.host, m.id, '  What did you eat today?  ');
    expect((await roomState(m.student, m.id)).card).toEqual({ question: 'What did you eat today?', starters: [] });
    await newCard(m.host, m.id, CARDS.B1[0].question);
    expect((await roomState(m.student, m.id)).card).toEqual(CARDS.B1[0]);
    await nextSpeaker(m.host, m.id, [m.student]);
    await clearCard(m.host, m.id);
    expect(await roomState(m.student, m.id)).toMatchObject({ card: null, speaker: null, yourTurn: false });
  });

  test('ready cards are English only, and a typed question has 1 to 200 characters', async () => {
    const m = await setup();
    await expect(newCard(m.host, m.id, '   ')).rejects.toThrow('1 to 200');
    await expect(newCard(m.host, m.id, 'a'.repeat(201))).rejects.toThrow('1 to 200');
    await sql(`update meetings set language = 'Japanese' where id = $1`, [m.id]);
    await expect(newCard(m.host, m.id)).rejects.toThrow('English');
  });

  test('turns go round fairly, only to students who are in the room', async () => {
    const m = await setup();
    const second = (await createUser({ fullName: 'Yen' })).id;
    const absent = (await createUser()).id;
    await bookAndConfirm(second, m.id);
    await bookAndConfirm(absent, m.id);
    const here = [m.host, m.student, second];
    const picked: string[] = [];
    for (let i = 0; i < 4; i++) {
      await nextSpeaker(m.host, m.id, here);
      const state = await roomState(m.host, m.id);
      picked.push((state.host && state.speakerId) || '');
    }
    expect(new Set(picked.slice(0, 2))).toEqual(new Set([m.student, second]));
    expect(new Set(picked.slice(2))).toEqual(new Set([m.student, second]));
    expect(picked[1]).not.toBe(picked[2]);
    const mine = await roomState(picked[3], m.id);
    expect(mine).toMatchObject({ yourTurn: true });
    expect(mine.speaker).toBeTruthy();

    await hostAction(m.host, m.id, { type: 'remove', userId: second });
    for (let i = 0; i < 2; i++) {
      await nextSpeaker(m.host, m.id, here);
      expect(await roomState(m.student, m.id)).toMatchObject({ yourTurn: true });
    }
    await expect(nextSpeaker(m.host, m.id, [m.host, second])).rejects.toThrow('No student');
  });

  test('only the tutor deals cards, and not after the class', async () => {
    const m = await setup();
    await expect(newCard(m.student, m.id)).rejects.toThrow('your class');
    await expect(nextSpeaker(m.student, m.id, [m.student])).rejects.toThrow('your class');
    await expect(clearCard(m.student, m.id)).rejects.toThrow('your class');
    await sql(`update meetings set status = 'ended' where id = $1`, [m.id]);
    await expect(newCard(m.host, m.id)).rejects.toThrow('over');
  });

  test('only the student whose turn it is can ask for help, and only the tutor is told', async () => {
    const m = await setup();
    const other = await createUser();
    await bookAndConfirm(other.id, m.id);
    await nextSpeaker(m.host, m.id, [m.student]);
    await expect(signTurn(other.id, m.id, 'help')).rejects.toThrow('not your turn');
    await signTurn(m.student, m.id, 'help');
    expect(await roomState(m.host, m.id)).toMatchObject({ sign: 'help', speakerId: m.student, turnAt: expect.any(String) });
    expect(await roomState(m.student, m.id)).toMatchObject({ helpAsked: true, yourTurn: true });
    const seen = await roomState(other.id, m.id);
    expect(seen).toMatchObject({ helpAsked: false, yourTurn: false });
    expect(seen).not.toHaveProperty('sign');
    await newCard(m.host, m.id);
    expect(await roomState(m.host, m.id)).toMatchObject({ sign: null, speakerId: m.student });
  });

  test('only the tutor and the one who passed know of a pass; a new card does not give it back, and someone else is next', async () => {
    const m = await setup();
    const other = await createUser();
    await bookAndConfirm(other.id, m.id);
    await nextSpeaker(m.host, m.id, [m.student]);
    const before = await roomState(other.id, m.id);
    expect(before.speaker).toBeTruthy();
    await signTurn(m.student, m.id, 'pass');
    // a classmate is sent exactly what they were sent before the pass
    expect(await roomState(other.id, m.id)).toEqual(before);
    await newCard(m.host, m.id);
    expect(await roomState(m.host, m.id)).toMatchObject({ sign: 'pass', speakerId: m.student });
    const mine = await roomState(m.student, m.id);
    expect(mine).toMatchObject({ speaker: null, yourTurn: false, helpAsked: false });
    expect(mine).not.toHaveProperty('sign');
    await expect(signTurn(m.student, m.id, 'help')).rejects.toThrow('not your turn');
    await nextSpeaker(m.host, m.id, [m.student, other.id]);
    expect(await roomState(m.host, m.id)).toMatchObject({ sign: null, speakerId: other.id });
    // a tap that comes after the tutor moved on leaves the next speaker alone
    await expect(signTurn(m.student, m.id, 'pass')).rejects.toThrow('not your turn');
    expect(await roomState(other.id, m.id)).toMatchObject({ yourTurn: true });
  });

  test('a student who was removed during their turn can no longer sign it', async () => {
    const m = await setup();
    await nextSpeaker(m.host, m.id, [m.student]);
    await sql(`update signups set status = 'removed' where meeting_id = $1 and user_id = $2`, [m.id, m.student]);
    await expect(signTurn(m.student, m.id, 'pass')).rejects.toThrow('not in this class');
    expect((await sql('select turn_sign from meetings where id = $1', [m.id]))[0].turn_sign).toBeNull();
  });
});
