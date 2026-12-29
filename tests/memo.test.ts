import { beforeAll, describe, expect, test, vi } from 'vitest';
import { loadProfile } from '@/lib/auth';
import { joinToken } from '@/lib/room-access';
import { listChat, memo, myMeetings, saveStudentNote, saveTutorNotes, sendChat, studentNote } from '@/lib/memo';
import { createMeeting } from '@/lib/meetings';
import { endMeeting } from '@/lib/points';
import { bookAndConfirm, createUser, meetingInput, resetDb, sql } from './helpers';

vi.mock('livekit-server-sdk', async (original) => ({
  ...(await original<typeof import('livekit-server-sdk')>()),
  RoomServiceClient: vi.fn(function () {
    return { createRoom: vi.fn(async () => {}), removeParticipant: vi.fn(async () => {}) };
  }),
}));

/** A live class that began 40 minutes ago; the third student booked but never came. */
async function held(topic = 'Food and markets') {
  const tutor = await createUser({ tutorStatus: 'approved' });
  const students = [await createUser(), await createUser(), await createUser()];
  const id = await createMeeting(tutor.id, meetingInput({ topic }));
  for (const s of students) await bookAndConfirm(s.id, id);
  await sql(`update meetings set starts_at = now() - interval '40 minutes', status = 'live' where id = $1`, [id]);
  for (const user of [tutor, students[0], students[1]]) {
    await sql(`insert into attendance values ($1, $2, $3, now() - interval '40 minutes', now())`, [`PA_${id}_${user.id}`, id, user.id]);
  }
  return { id, tutor, students, end: () => endMeeting(id, Date.now()) };
}

describe('chat, notes and memo', () => {
  beforeAll(resetDb);

  test('only the tutor and booked students of a running class chat', async () => {
    const m = await held();
    await sendChat(m.students[0].id, m.id, '  Hello  ');
    await sendChat(m.tutor.id, m.id, 'Welcome');
    expect((await listChat(m.students[1].id, m.id)).map((c) => c.text)).toEqual(['Hello', 'Welcome']);
    // the reader is told which messages are theirs and which are the tutor's, never anyone's account id
    expect((await listChat(m.students[0].id, m.id)).map((c) => [c.mine, c.tutor])).toEqual([[true, false], [false, true]]);
    expect(Object.keys((await listChat(m.students[0].id, m.id))[0]).sort()).toEqual(['at', 'id', 'mine', 'name', 'text', 'tutor']);
    const outsider = await createUser();
    await expect(sendChat(outsider.id, m.id, 'hi')).rejects.toThrow('not in this class');
    await expect(listChat(outsider.id, m.id)).rejects.toThrow('not in this class');
    await expect(sendChat(m.students[0].id, m.id, 'x'.repeat(501))).rejects.toThrow('500');
    await m.end();
    await expect(sendChat(m.students[0].id, m.id, 'late')).rejects.toThrow('over');
  });

  test('the LiveKit token cannot send its own chat', async () => {
    const m = await held();
    const token = await joinToken(await loadProfile(m.students[0].id), m.id);
    expect(JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).video.canPublishData).toBe(false);
  });

  test('the memo holds topic, attendance, chat and notes', async () => {
    const m = await held();
    await sendChat(m.students[0].id, m.id, 'How much is this?');
    await saveTutorNotes(m.tutor.id, m.id, { words: 'bargain', mistakes: 'much/many', practise: 'prices' });
    await expect(saveTutorNotes(m.students[0].id, m.id, { words: 'x', mistakes: '', practise: '' })).rejects.toThrow('your class');
    await m.end();
    const page = await memo(m.students[0].id, m.id);
    expect(page).toMatchObject({
      topic: 'Food and markets',
      chat: [{ name: m.students[0].fullName, text: 'How much is this?' }],
      notes: { words: 'bargain', mistakes: 'much/many', practise: 'prices' },
    });
    expect(page).not.toHaveProperty('spoke');
    expect(page.attended.sort()).toEqual([m.students[0].fullName, m.students[1].fullName].sort());
  });

  test('an absent, removed or unrelated student cannot read it', async () => {
    const m = await held();
    await sql(`update signups set status = 'removed' where meeting_id = $1 and user_id = $2`, [m.id, m.students[1].id]);
    await expect(memo(m.students[0].id, m.id)).rejects.toThrow('after the class');
    await m.end();
    for (const user of [m.students[1], m.students[2], await createUser()]) {
      await expect(memo(user.id, m.id)).rejects.toThrow('took part');
    }
    await expect(memo(m.tutor.id, m.id)).resolves.toBeTruthy();
  });

  test('a private note is visible only to its writer', async () => {
    const m = await held();
    await m.end();
    await saveStudentNote(m.students[0].id, m.id, 'revise numbers');
    await saveStudentNote(m.students[0].id, m.id, 'revise numbers and prices');
    expect((await memo(m.students[0].id, m.id)).myNote).toBe('revise numbers and prices');
    expect((await memo(m.students[1].id, m.id)).myNote).toBe('');
    expect((await memo(m.tutor.id, m.id)).myNote).toBe('');
    await expect(saveStudentNote(m.students[2].id, m.id, 'x')).rejects.toThrow('took part');
  });

  test('a booked student writes before the end and finds the same note after it', async () => {
    const m = await held();
    await saveStudentNote(m.students[0].id, m.id, 'my idea');
    expect(await studentNote(m.students[0].id, m.id)).toBe('my idea');
    expect(await studentNote(m.students[1].id, m.id)).toBe('');
    const stranger = await createUser();
    await expect(saveStudentNote(stranger.id, m.id, 'x')).rejects.toThrow('not in this class');
    await sql(`insert into signups (meeting_id, user_id, status, hold_expires_at) values ($1, $2, 'held', now() + interval '10 minutes')`, [m.id, stranger.id]);
    await expect(saveStudentNote(stranger.id, m.id, 'x')).rejects.toThrow('not in this class');
    // the last words of a student just removed are kept until the class ends, not after
    await sql(`update signups set status = 'removed' where meeting_id = $1 and user_id = $2`, [m.id, m.students[1].id]);
    await saveStudentNote(m.students[1].id, m.id, 'last words');
    expect(await studentNote(m.students[1].id, m.id)).toBe('last words');
    await m.end();
    await expect(saveStudentNote(m.students[1].id, m.id, 'x')).rejects.toThrow('took part');
    expect((await memo(m.students[0].id, m.id)).myNote).toBe('my idea');
  });

  test('notes changed on another page are not written over', async () => {
    const m = await held();
    const empty = { words: '', mistakes: '', practise: '' };
    const mine = { ...empty, words: 'menu ' };
    await saveTutorNotes(m.tutor.id, m.id, mine, [empty]);
    // the box knows its text as typed, the database as trimmed
    await saveTutorNotes(m.tutor.id, m.id, { ...mine, words: 'menu bill' }, [mine]);
    await expect(saveTutorNotes(m.tutor.id, m.id, { ...empty, mistakes: 'much/many' }, [mine])).rejects.toThrow('another page');
    expect((await sql('select words, mistakes from tutor_notes where meeting_id = $1', [m.id]))[0]).toEqual({ words: 'menu bill', mistakes: '' });
    // a save that arrived although its answer was lost is no reason to refuse the next
    await saveTutorNotes(m.tutor.id, m.id, { ...empty, words: 'menu bill tip' }, [mine, { ...empty, words: 'menu bill' }]);
    await saveStudentNote(m.students[0].id, m.id, 'phone', ['']);
    await expect(saveStudentNote(m.students[0].id, m.id, 'laptop', [''])).rejects.toThrow('another page');
    expect(await studentNote(m.students[0].id, m.id)).toBe('phone');
  });

  test('nobody writes in a cancelled class', async () => {
    const m = await held();
    await sql(`update meetings set status = 'cancelled', cancel_reason = 'ill' where id = $1`, [m.id]);
    await expect(saveStudentNote(m.students[0].id, m.id, 'x')).rejects.toThrow('over');
  });

  test('search matches the topic, the tutor notes and your own note, never another person note', async () => {
    const m = await held('Travel plans');
    await saveTutorNotes(m.tutor.id, m.id, { words: 'itinerary', mistakes: '', practise: '' });
    await m.end();
    await saveStudentNote(m.students[0].id, m.id, 'passport phrases');
    const found = async (user: string, query: string) => (await myMeetings(user, query)).map((x) => x.id);
    expect(await found(m.students[0].id, 'travel')).toEqual([m.id]);
    expect(await found(m.students[0].id, 'ITINERARY')).toEqual([m.id]);
    expect(await found(m.students[0].id, 'passport')).toEqual([m.id]);
    expect(await found(m.students[1].id, 'passport')).toEqual([]);
    expect(await found(m.students[2].id, '')).toEqual([]); // did not attend
  });

  test('chat text and notes never reach the audit log', async () => {
    const m = await held();
    await sendChat(m.students[0].id, m.id, 'very-secret-words');
    await saveTutorNotes(m.tutor.id, m.id, { words: 'very-secret-words', mistakes: '', practise: '' });
    await m.end();
    await saveStudentNote(m.students[0].id, m.id, 'very-secret-words');
    expect(JSON.stringify(await sql('select * from audit'))).not.toContain('very-secret-words');
  });
});
