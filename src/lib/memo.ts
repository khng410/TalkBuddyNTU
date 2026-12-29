import 'server-only';
import { db } from './db';
import { AppError } from './errors';
import { assertNotOver, getMeeting, listSignups, ownMeeting, type Meeting } from './meetings';
import { attendanceOf } from './points';
import { minutesPresent } from './settle';

/** The tutor, or a booked student of this class. */
async function inClass(userId: string, meetingId: string) {
  const meeting = await getMeeting(meetingId);
  const signups = meeting ? await listSignups(meetingId) : [];
  if (!meeting || (meeting.tutor_id !== userId && !signups.some((s) => s.user_id === userId && s.status === 'joined'))) {
    throw new AppError('You are not in this class');
  }
  return meeting;
}

export async function sendChat(userId: string, meetingId: string, text: string) {
  const meeting = await inClass(userId, meetingId);
  assertNotOver(meeting);
  if (Date.now() < Date.parse(meeting.starts_at) - 10 * 60_000) throw new AppError('The room is not open yet');
  const message = text.trim();
  if (!message) return;
  if (message.length > 500) throw new AppError('A message can have up to 500 characters');
  const { error } = await db().from('chat').insert({ meeting_id: meetingId, user_id: userId, text: message });
  if (error) throw error;
}

/** The newest 1000 messages, oldest first. */
async function chatOf(meetingId: string) {
  const { data, error } = await db().from('chat').select('id, at, text, user_id, profiles(full_name)').eq('meeting_id', meetingId).order('id', { ascending: false }).limit(1000);
  if (error) throw error;
  const rows = data as unknown as { id: number; at: string; text: string; user_id: string; profiles: { full_name: string } }[];
  return rows.reverse().map((r) => ({ id: r.id, at: r.at, text: r.text, name: r.profiles.full_name, userId: r.user_id }));
}

/** Says which messages are the reader's and which the tutor's, and leaves out everyone's account id. */
const chatFor = (userId: string, tutorId: string, chat: Awaited<ReturnType<typeof chatOf>>) =>
  chat.map(({ userId: from, ...message }) => ({ ...message, mine: from === userId, tutor: from === tutorId }));

export async function listChat(userId: string, meetingId: string) {
  const meeting = await inClass(userId, meetingId);
  return chatFor(userId, meeting.tutor_id, await chatOf(meetingId));
}

export type Notes = { words: string; mistakes: string; practise: string };

const clipped = (notes: Notes): Notes => {
  const clip = (value: string) => value.trim().slice(0, 2000);
  return { words: clip(notes.words), mistakes: clip(notes.mistakes), practise: clip(notes.practise) };
};
const clippedNote = (text: string) => text.trim().slice(0, 4000);

/**
 * For the boxes that save by themselves: refuses when the stored text is none of those the box knows, so that a second
 * tab or device is not written over unseen.
 */
// ponytail: read then write; two devices saving in the same instant could still collide. A version column if it ever matters
function assertKnown(stored: string, known: string[]) {
  if (!known.includes(stored)) throw new AppError('These notes were changed on another page. Copy what you typed, then reload.');
}

export async function saveTutorNotes(tutorId: string, meetingId: string, notes: Notes, known?: Notes[]) {
  await ownMeeting(tutorId, meetingId);
  const next = clipped(notes);
  const asText = (n: Notes) => JSON.stringify([n.words, n.mistakes, n.practise]);
  if (known) assertKnown(asText((await tutorNotes(meetingId)) ?? { words: '', mistakes: '', practise: '' }), [next, ...known.map(clipped)].map(asText));
  const row = { meeting_id: meetingId, ...next };
  const { error } = await db().from('tutor_notes').upsert(row);
  if (error) throw error;
}

export async function tutorNotes(meetingId: string): Promise<Notes | null> {
  const { data, error } = await db().from('tutor_notes').select('words, mistakes, practise').eq('meeting_id', meetingId).maybeSingle();
  if (error) throw error;
  return data;
}

/** A finished class the person hosted, or was booked for and actually came to. */
export async function tookPart(userId: string, meetingId: string): Promise<Meeting> {
  const meeting = await getMeeting(meetingId);
  if (!meeting || meeting.status !== 'ended') throw new AppError('The memo is available after the class');
  if (meeting.tutor_id === userId) return meeting;
  const booked = (await listSignups(meetingId)).some((s) => s.user_id === userId && s.status === 'joined');
  if (!booked || !(await attendanceOf(meetingId))[userId]) throw new AppError('Only those who took part can read this memo');
  return meeting;
}

/** One's own note, for before and during the class; afterwards it comes with the memo. */
export async function studentNote(userId: string, meetingId: string): Promise<string> {
  const { data, error } = await db().from('student_notes').select('text').eq('meeting_id', meetingId).eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return data?.text ?? '';
}

export async function saveStudentNote(userId: string, meetingId: string, text: string, known?: string[]) {
  const meeting = await getMeeting(meetingId);
  // before the end anyone with a seat may write; afterwards only those who came
  if (meeting?.status === 'ended') await tookPart(userId, meetingId);
  else {
    // a student just removed too: their last words are still on the way, and nobody else reads them
    const seat = meeting && (await listSignups(meetingId)).find((s) => s.user_id === userId && s.status !== 'held');
    if (!seat) throw new AppError('You are not in this class');
    assertNotOver(meeting);
  }
  const next = clippedNote(text);
  if (known) assertKnown(await studentNote(userId, meetingId), [next, ...known.map(clippedNote)]);
  const { error } = await db().from('student_notes').upsert({ meeting_id: meetingId, user_id: userId, text: next });
  if (error) throw error;
}

export async function memo(viewerId: string, meetingId: string) {
  const meeting = await tookPart(viewerId, meetingId);
  const [attendance, signups, chat, notes, mine] = await Promise.all([
    attendanceOf(meetingId),
    listSignups(meetingId),
    chatOf(meetingId),
    tutorNotes(meetingId),
    studentNote(viewerId, meetingId),
  ]);
  const students = signups.filter((s) => s.status === 'joined' && attendance[s.user_id]);
  return {
    topic: meeting.topic,
    language: meeting.language,
    level: meeting.level,
    startsAt: meeting.starts_at,
    attended: students.map((s) => s.profiles.full_name),
    minutes: Math.round(minutesPresent(attendance[viewerId] ?? [], Date.parse(meeting.ended_at!))),
    chat: chatFor(viewerId, meeting.tutor_id, chat),
    notes,
    myNote: mine,
  };
}

/** Your finished classes, newest first, optionally filtered by words in the topic, the tutor's notes or your own note. */
export async function myMeetings(userId: string, query: string) {
  // ponytail: filters your newest 200 in memory; a Postgres text search when someone has more than that
  const [hosted, booked, attended, mine] = await Promise.all([
    db().from('meetings').select('id').eq('tutor_id', userId),
    db().from('signups').select('meeting_id').eq('user_id', userId).eq('status', 'joined'),
    db().from('attendance').select('meeting_id').eq('user_id', userId).not('joined_at', 'is', null),
    db().from('student_notes').select('meeting_id, text').eq('user_id', userId),
  ]);
  const failed = hosted.error ?? booked.error ?? attended.error ?? mine.error;
  if (failed) throw failed;
  const came = new Set(attended.data!.map((a) => a.meeting_id));
  const ids = [...hosted.data!.map((m) => m.id), ...booked.data!.map((s) => s.meeting_id).filter((id) => came.has(id))];
  if (!ids.length) return [];
  const { data, error } = await db()
    .from('meetings')
    .select('id, tutor_id, topic, language, level, starts_at, tutor_notes(words, mistakes, practise)')
    .in('id', ids)
    .eq('status', 'ended')
    .order('starts_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  const rows = data as unknown as { id: string; tutor_id: string; topic: string; language: string; level: string; starts_at: string; tutor_notes: Notes | null }[];
  const wanted = query.trim().toLowerCase();
  const notes = new Map(mine.data!.map((n) => [n.meeting_id, n.text as string]));
  return rows.filter((m) =>
    [m.topic, m.language, m.tutor_notes?.words, m.tutor_notes?.mistakes, m.tutor_notes?.practise, notes.get(m.id)]
      .join('\n')
      .toLowerCase()
      .includes(wanted),
  );
}
