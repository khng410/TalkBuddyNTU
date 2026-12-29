import { beforeAll, describe, expect, test } from 'vitest';
import { db } from '@/lib/db';
import { createMeeting, listOpenMeetings, removeStudent, updateMeeting, withdraw } from '@/lib/meetings';
import { cancelByTutor } from '@/lib/cancel';
import { formatVN, parseVN, toInputVN } from '@/lib/time';
import { createUser, inHours, meetingInput, resetDb, bookAndConfirm } from './helpers';

const tutor = () => createUser({ tutorStatus: 'approved' });
const joined = async (meetingId: string) =>
  (await db().from('signups').select('user_id').eq('meeting_id', meetingId).eq('status', 'joined')).data!;

describe('meetings', () => {
  beforeAll(resetDb);

  test('length 29 and 61 rejected, 30 and 60 accepted', async () => {
    const t = await tutor();
    for (const lengthMin of [29, 61]) await expect(createMeeting(t.id, meetingInput({ lengthMin }))).rejects.toThrow('30');
    for (const lengthMin of [30, 60]) await expect(createMeeting(t.id, meetingInput({ lengthMin, startsAt: inHours(lengthMin) }))).resolves.toBeTruthy();
  });

  test('seats 2 and 8 rejected, 3 and 7 accepted', async () => {
    const t = await tutor();
    for (const seats of [2, 8]) await expect(createMeeting(t.id, meetingInput({ seats }))).rejects.toThrow('seats');
    for (const seats of [3, 7]) await expect(createMeeting(t.id, meetingInput({ seats, startsAt: inHours(48 + seats) }))).resolves.toBeTruthy();
  });

  test('empty topic and a start time in the past are rejected', async () => {
    const t = await tutor();
    await expect(createMeeting(t.id, meetingInput({ topic: '  ' }))).rejects.toThrow('topic');
    await expect(createMeeting(t.id, meetingInput({ startsAt: new Date(Date.now() - 60_000) }))).rejects.toThrow('future');
    await expect(createMeeting(t.id, meetingInput({ startsAt: new Date('nonsense') }))).rejects.toThrow('future');
  });

  test('the description is optional, keeps line breaks and stops at 1000 characters', async () => {
    const t = await tutor();
    const about = async (id: string) => (await db().from('meetings').select('about').eq('id', id).single()).data!.about;
    expect(await about(await createMeeting(t.id, meetingInput()))).toBe('');
    const id = await createMeeting(t.id, meetingInput({ startsAt: inHours(72), about: '  Ordering food.\r\nBring a dish.  ' }));
    expect(await about(id)).toBe('Ordering food.\nBring a dish.');
    // a browser counts a line break as one character but sends two
    await updateMeeting(t.id, id, meetingInput({ startsAt: inHours(72), about: 'a\r\n'.repeat(500) }));
    await expect(updateMeeting(t.id, id, meetingInput({ about: 'x'.repeat(1001) }))).rejects.toThrow('1000');
  });

  test('questions come one on each line: at most 5, of 200 characters', async () => {
    const t = await tutor();
    const questions = async (id: string) => (await db().from('meetings').select('questions').eq('id', id).single()).data!.questions;
    const id = await createMeeting(t.id, meetingInput({ questions: ' Where did you go?\r\n\r\nWho with?\nWho with?\n' }));
    expect(await questions(id)).toEqual(['Where did you go?', 'Who with?']);
    const save = (text: string) => updateMeeting(t.id, id, meetingInput({ questions: text }));
    await expect(save('1\n2\n3\n4\n5\n6')).rejects.toThrow('5 questions');
    await expect(save('x'.repeat(201))).rejects.toThrow('200');
    await save(`1\n2\n3\n4\n${'x'.repeat(200)}`);
    expect(await questions(id)).toHaveLength(5);
    await updateMeeting(t.id, id, meetingInput());
    expect(await questions(id)).toHaveLength(5); // a form that has no such box
    await save('');
    expect(await questions(id)).toEqual([]);
  });

  test('only an approved tutor creates', async () => {
    const user = await createUser({ tutorStatus: 'pending' });
    await expect(createMeeting(user.id, meetingInput())).rejects.toThrow('tutor');
  });

  test('only the owner edits, cancels or removes', async () => {
    const [owner, other, student] = [await tutor(), await tutor(), await createUser()];
    const id = await createMeeting(owner.id, meetingInput());
    await bookAndConfirm(student.id, id);
    await expect(updateMeeting(other.id, id, meetingInput())).rejects.toThrow('your class');
    await expect(cancelByTutor(other.id, id, 'Sick')).rejects.toThrow('your class');
    await expect(removeStudent(other.id, id, student.id)).rejects.toThrow('your class');
    await updateMeeting(owner.id, id, meetingInput({ topic: 'Food' }));
    await cancelByTutor(owner.id, id, 'Sick');
    const { data } = await db().from('meetings').select('topic, status').eq('id', id).single();
    expect(data).toEqual({ topic: 'Food', status: 'cancelled' });
  });

  test('last seat goes to one of two simultaneous sign-ups', async () => {
    const id = await createMeeting((await tutor()).id, meetingInput({ seats: 3 }));
    for (let i = 0; i < 2; i++) await bookAndConfirm((await createUser()).id, id);
    const [a, b] = [await createUser(), await createUser()];
    const results = await Promise.allSettled([bookAndConfirm(a.id, id), bookAndConfirm(b.id, id)]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(await joined(id)).toHaveLength(3);
  });

  test('seats cannot drop below the number signed up', async () => {
    const t = await tutor();
    const id = await createMeeting(t.id, meetingInput({ seats: 5 }));
    for (let i = 0; i < 4; i++) await bookAndConfirm((await createUser()).id, id);
    await expect(updateMeeting(t.id, id, meetingInput({ seats: 3 }))).rejects.toThrow('signed up');
  });

  test('removed, blocked, or own-meeting sign-up rejected', async () => {
    const [t, removed, blocked] = [await tutor(), await createUser(), await createUser()];
    const id = await createMeeting(t.id, meetingInput());
    await bookAndConfirm(removed.id, id);
    await removeStudent(t.id, id, removed.id);
    await expect(bookAndConfirm(removed.id, id)).rejects.toThrow('removed');
    await withdraw(removed.id, id);
    await expect(bookAndConfirm(removed.id, id)).rejects.toThrow('removed');
    await db().from('blocks').insert({ tutor_id: t.id, student_id: blocked.id });
    await expect(bookAndConfirm(blocked.id, id)).rejects.toThrow('cannot join');
    await expect(bookAndConfirm(t.id, id)).rejects.toThrow('own class');
  });

  test('open meetings are listed with the tutor name', async () => {
    const t = await createUser({ tutorStatus: 'approved', fullName: 'Thu Vo' });
    const id = await createMeeting(t.id, meetingInput());
    expect((await listOpenMeetings()).find((m) => m.id === id)?.profiles.full_name).toBe('Thu Vo');
  });

  test('cancelled meetings take no sign-ups, and a student can withdraw', async () => {
    const [t, student] = [await tutor(), await createUser()];
    const id = await createMeeting(t.id, meetingInput());
    await bookAndConfirm(student.id, id);
    await withdraw(student.id, id);
    expect(await joined(id)).toHaveLength(0);
    await cancelByTutor(t.id, id, 'Sick');
    await expect(bookAndConfirm(student.id, id)).rejects.toThrow('closed');
  });
});

describe('Vietnam time', () => {
  test('form values are read and shown as Vietnam time', () => {
    const date = parseVN('2026-12-20T18:30');
    expect(date.toISOString()).toBe('2026-12-20T11:30:00.000Z');
    expect(toInputVN(date)).toBe('2026-12-20T18:30');
    expect(formatVN(date)).toContain('18:30');
  });
});
