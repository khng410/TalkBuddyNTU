import 'server-only';
import type { Card } from './cards';
import { loadProfile } from './auth';
import { db, rpc } from './db';
import { AppError } from './errors';

export type MeetingInput = { topic: string; language: string; level: string; startsAt: Date; lengthMin: number; seats: number; about?: string; /** one on each line; left out, the stored ones stay */ questions?: string };

export type Meeting = {
  id: string;
  tutor_id: string;
  topic: string;
  about: string;
  language: string;
  level: string;
  starts_at: string;
  length_min: number;
  seats: number;
  status: 'scheduled' | 'live' | 'ended' | 'cancelled';
  /** what students can prepare, written by the tutor */
  questions: string[];
  card: Card | null;
  speaker_id: string | null;
  /** when the turn began, and what the speaker told the tutor about it */
  turn_at: string | null;
  turn_sign: 'help' | 'pass' | null;
  locked: boolean;
  screen_share: boolean;
  mics_off: boolean;
  cameras_off: boolean;
  counted: boolean;
  cancel_reason: string | null;
  ended_at: string | null;
  paid_at: string | null;
  created_at: string;
  /** made from a class request: students agreed to its topic, language, level and time */
  requested: boolean;
};

/** What a class is and when: checked the same for a class and for a request. */
export function classFacts(input: Pick<MeetingInput, 'topic' | 'language' | 'level' | 'startsAt'>) {
  const topic = input.topic.trim();
  const language = input.language.trim();
  const level = input.level.trim();
  if (!topic || !language || !level || Math.max(topic.length, language.length, level.length) > 120) {
    throw new AppError('Enter a topic, language and level (up to 120 characters each)');
  }
  if (!(input.startsAt.getTime() > Date.now())) throw new AppError('Choose a start time in the future');
  return { topic, language, level, starts_at: input.startsAt.toISOString() };
}

/** What the tutor alone decides. */
export function classDetails(input: Pick<MeetingInput, 'about' | 'lengthMin' | 'seats' | 'questions'>) {
  // forms send \r\n for each line break; store one character, as the box counted it
  const about = (input.about ?? '').replace(/\r\n/g, '\n').trim();
  if (about.length > 1000) throw new AppError('Keep the description to 1000 characters');
  const whole = (n: number, min: number, max: number) => Number.isInteger(n) && n >= min && n <= max;
  if (!whole(input.lengthMin, 30, 60)) throw new AppError('A class lasts 30 to 60 minutes');
  if (!whole(input.seats, 3, 7)) throw new AppError('Offer 3 to 7 seats');
  const questions = [...new Set((input.questions ?? '').split('\n').map((q) => q.trim()).filter(Boolean))];
  if (questions.length > 5) throw new AppError('Write at most 5 questions, one on each line');
  if (questions.some((q) => q.length > 200)) throw new AppError('Keep each question to 200 characters, one on each line');
  return { about, length_min: input.lengthMin, seats: input.seats, ...(input.questions !== undefined && { questions }) };
}

const toRow = (input: MeetingInput) => ({ ...classFacts(input), ...classDetails(input) });

export async function getMeeting(id: string): Promise<Meeting | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data, error } = await db().from('meetings').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}

/** A class you taught, for reading: it stays yours after your tutor approval is removed. */
export async function taughtMeeting(tutorId: string, id: string) {
  const meeting = await getMeeting(id);
  if (!meeting || meeting.tutor_id !== tutorId) throw new AppError('This is not your class');
  return meeting;
}

/** A class you may change: yours, and you are still an approved tutor. */
export async function ownMeeting(tutorId: string, id: string) {
  const meeting = await taughtMeeting(tutorId, id);
  if ((await loadProfile(tutorId)).tutorStatus !== 'approved') throw new AppError('Only an approved tutor can do this');
  return meeting;
}

/** Once a meeting is over nobody can be removed, or a tutor could use it to stop ratings. */
export function assertNotOver(meeting: Meeting) {
  if (meeting.status === 'ended' || meeting.status === 'cancelled') throw new AppError('This class is over');
}

/** The tutor is in the room: the class runs. Changes nothing once it is live or over. */
export async function goLive(meetingId: string) {
  const { error } = await db().from('meetings').update({ status: 'live' }).eq('id', meetingId).eq('status', 'scheduled');
  if (error) throw error;
}

async function scheduledOwnMeeting(tutorId: string, id: string) {
  const meeting = await ownMeeting(tutorId, id);
  if (meeting.status !== 'scheduled') throw new AppError('This class has already started or is closed');
  return meeting;
}

export async function createMeeting(tutorId: string, input: MeetingInput): Promise<string> {
  const tutor = await loadProfile(tutorId);
  if (tutor.tutorStatus !== 'approved' || !tutor.isActive) throw new AppError('Only an approved tutor can do this');
  const { data, error } = await db().from('meetings').insert({ tutor_id: tutorId, ...toRow(input) }).select('id').single();
  if (error) throw error;
  return data.id;
}

export async function updateMeeting(tutorId: string, id: string, input: MeetingInput) {
  const meeting = await scheduledOwnMeeting(tutorId, id);
  // the students were booked on these four, so they stay whatever the form says
  const row = meeting.requested ? classDetails(input) : toRow(input);
  // ponytail: a sign-up landing during this edit could exceed the new seat count; lock the row if it ever matters
  if ((await seatsTaken(id)) > row.seats) {
    throw new AppError('More students than that have already signed up');
  }
  const { error } = await db().from('meetings').update(row).eq('id', id);
  if (error) throw error;
}

/** Holds a seat for 10 minutes; returns when the hold runs out. */
export async function book(userId: string, meetingId: string) {
  return new Date(await rpc<string>('book', { p_user: userId, p_meeting: meetingId }));
}

export const confirmBooking = (userId: string, meetingId: string) =>
  rpc<void>('confirm_booking', { p_user: userId, p_meeting: meetingId });

export const seatsTaken = (meetingId: string) => rpc<number>('seats_taken', { p_meeting: meetingId });

/** Gives up a seat. Late, for a seat that came from a request, it also brings a flag. */
export const withdraw = (userId: string, meetingId: string) => rpc<void>('withdraw_booking', { p_user: userId, p_meeting: meetingId });

export async function removeStudent(tutorId: string, meetingId: string, studentId: string) {
  assertNotOver(await ownMeeting(tutorId, meetingId));
  const { error } = await db().from('signups').update({ status: 'removed' }).eq('meeting_id', meetingId).eq('user_id', studentId);
  if (error) throw error;
}

export async function restoreStudent(tutorId: string, meetingId: string, studentId: string) {
  const meeting = await ownMeeting(tutorId, meetingId);
  assertNotOver(meeting);
  const block = await db().from('blocks').select('student_id').eq('tutor_id', tutorId).eq('student_id', studentId).maybeSingle();
  if (block.error) throw block.error;
  if (block.data) throw new AppError('Unblock this student first, on the Tutoring page');
  const until = (await loadProfile(studentId)).blockedUntil;
  if (until && Date.parse(until) > Date.now()) throw new AppError('An admin has blocked this account');
  // ponytail: a booking landing between this count and the update could exceed the seats; lock the row if it ever matters
  if ((await seatsTaken(meetingId)) >= meeting.seats) throw new AppError('The class is full: someone else took the seat');
  const { data, error } = await db()
    .from('signups')
    // this seat is the tutor's doing, not the promise made with a request, so it can bring no automatic flag
    .update({ status: 'joined', from_request: false, hand_raised_at: null, mic_allowed: !meeting.mics_off, cam_blocked: meeting.cameras_off })
    .eq('meeting_id', meetingId)
    .eq('user_id', studentId)
    .eq('status', 'removed')
    .select('user_id');
  if (error) throw error;
  if (!data.length) throw new AppError('That student was not removed from this class');
}

export async function listSignups(meetingId: string) {
  const { data, error } = await db().from('signups').select('user_id, status, hold_expires_at, hand_raised_at, mic_allowed, cam_blocked, spoke, from_request, practised_at, profiles(full_name)').eq('meeting_id', meetingId);
  if (error) throw error;
  return data as unknown as { user_id: string; status: 'held' | 'joined' | 'removed'; hold_expires_at: string | null; hand_raised_at: string | null; mic_allowed: boolean; cam_blocked: boolean; spoke: boolean; from_request: boolean; practised_at: string | null; profiles: { full_name: string } }[];
}

/** The ids of the classes this person has a confirmed seat in. */
export async function bookedIds(userId: string) {
  const { data, error } = await db().from('signups').select('meeting_id').eq('user_id', userId).eq('status', 'joined');
  if (error) throw error;
  return new Set(data.map((s) => s.meeting_id as string));
}

/** Meetings that are still open, soonest first. */
export async function listOpenMeetings() {
  const { data, error } = await db()
    .from('meetings')
    .select('*, profiles!meetings_tutor_id_fkey(full_name)')
    .in('status', ['scheduled', 'live'])
    .gt('starts_at', new Date(Date.now() - 3600_000).toISOString())
    .order('starts_at')
    .limit(100);
  if (error) throw error;
  return data as (Meeting & { profiles: { full_name: string } })[];
}

/** Planned classes for one student, soonest first: `booked`, and `open`, where they could take a seat (as in the database's book()). */
// ponytail: leaves out the first hours when only priority holders may book; those classes count as open here
export async function classesFor(userId: string) {
  const [meetings, own, blocks] = await Promise.all([
    listOpenMeetings(),
    db().from('signups').select('meeting_id, status').eq('user_id', userId),
    db().from('blocks').select('tutor_id').eq('student_id', userId),
  ]);
  if (own.error ?? blocks.error) throw own.error ?? blocks.error;
  const planned = meetings.filter((m) => Date.parse(m.starts_at) + m.length_min * 60_000 > Date.now());
  const mine = new Map(own.data!.map((s) => [s.meeting_id as string, s.status as string]));
  const blockedBy = new Set(blocks.data!.map((b) => b.tutor_id as string));
  const others = planned.filter((m) => m.tutor_id !== userId && !blockedBy.has(m.tutor_id) && !['joined', 'removed'].includes(mine.get(m.id) ?? ''));
  // the same count as seats_taken() in the database, for all of them in one question
  const taken = await db()
    .from('signups')
    .select('meeting_id')
    .in('meeting_id', others.map((m) => m.id))
    .or(`status.eq.joined,and(status.eq.held,hold_expires_at.gt.${new Date().toISOString()})`);
  if (taken.error) throw taken.error;
  const count = new Map<string, number>();
  for (const s of taken.data) count.set(s.meeting_id, (count.get(s.meeting_id) ?? 0) + 1);
  return { booked: planned.filter((m) => mine.get(m.id) === 'joined'), open: others.filter((m) => (count.get(m.id) ?? 0) < m.seats) };
}

/** Finished meetings this person hosted or signed up for, newest first. */
export async function listPastMeetings(userId: string) {
  const mine = await db().from('signups').select('meeting_id').eq('user_id', userId).neq('status', 'held');
  if (mine.error) throw mine.error;
  const ids = mine.data.map((s) => s.meeting_id);
  const { data, error } = await db()
    .from('meetings')
    .select('*')
    .in('status', ['ended', 'cancelled'])
    .or(`tutor_id.eq.${userId}${ids.length ? `,id.in.(${ids.join(',')})` : ''}`)
    .order('starts_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  return data as Meeting[];
}
