import 'server-only';
import { cardFor, CARDS, type Card } from './cards';
import { db, rpc } from './db';
import { AppError } from './errors';
import { assertNotOver, getMeeting, listSignups, ownMeeting } from './meetings';

async function setHand(userId: string, meetingId: string, at: string | null) {
  const { data, error } = await db()
    .from('signups')
    .update({ hand_raised_at: at })
    .eq('meeting_id', meetingId)
    .eq('user_id', userId)
    .eq('status', 'joined')
    .select('user_id');
  if (error) throw error;
  if (!data.length) throw new AppError('You are not in this class');
}

export const raiseHand = (userId: string, meetingId: string) => setHand(userId, meetingId, new Date().toISOString());
export const lowerHand = (userId: string, meetingId: string) => setHand(userId, meetingId, null);

/** The speaking card and whose turn it is, seen by everyone in the class. */
type Turn = { card: Card | null; speaker: string | null };

export type RoomState =
  | (Turn & { host: true; speakerId: string | null; sign: 'help' | 'pass' | null; turnAt: string | null; students: { id: string; name: string; handRaisedAt: string | null; micAllowed: boolean; camBlocked: boolean }[]; removed: { id: string; name: string }[] })
  | (Turn & { host: false; handRaised: boolean; micAllowed: boolean; camBlocked: boolean; yourTurn: boolean; helpAsked: boolean });

/** What the room page shows: everyone to the tutor, only your own seat to a student. */
export async function roomState(userId: string, meetingId: string): Promise<RoomState> {
  const meeting = await getMeeting(meetingId);
  const signups = await listSignups(meetingId);
  const joined = signups.filter((s) => s.status === 'joined');
  const speaker = joined.find((s) => s.user_id === meeting?.speaker_id);
  const turn: Turn = { card: meeting?.card ?? null, speaker: speaker?.profiles.full_name ?? null };
  if (meeting?.tutor_id === userId) {
    const students = joined.map((s) => ({
      id: s.user_id,
      name: s.profiles.full_name,
      handRaisedAt: s.hand_raised_at,
      micAllowed: s.mic_allowed,
      camBlocked: s.cam_blocked,
    }));
    // raised hands first, longest waiting at the top
    students.sort((a, b) => (a.handRaisedAt ?? '9').localeCompare(b.handRaisedAt ?? '9') || a.name.localeCompare(b.name));
    const removed = signups.filter((s) => s.status === 'removed').map((s) => ({ id: s.user_id, name: s.profiles.full_name }));
    return { ...turn, host: true, speakerId: speaker?.user_id ?? null, sign: speaker ? (meeting.turn_sign ?? null) : null, turnAt: speaker ? meeting.turn_at : null, students, removed };
  }
  const mine = joined.find((s) => s.user_id === userId);
  if (!mine) throw new AppError('You are not in this class');
  // a pass is between the student and the tutor. The others keep seeing the turn until the tutor moves on: a name that
  // went while the card stayed would tell them
  const passed = meeting?.turn_sign === 'pass';
  const mySpeech = speaker?.user_id === userId;
  const yourTurn = mySpeech && !passed;
  return { ...turn, speaker: mySpeech && passed ? null : turn.speaker, host: false, handRaised: !!mine.hand_raised_at, micAllowed: mine.mic_allowed, camBlocked: mine.cam_blocked, yourTurn, helpAsked: yourTurn && meeting?.turn_sign === 'help' };
}

async function tutorsRoom(tutorId: string, meetingId: string) {
  const meeting = await ownMeeting(tutorId, meetingId);
  assertNotOver(meeting);
  return meeting;
}

async function setCard(meetingId: string, row: { card?: Card | null; speaker_id?: string | null; turn_at?: string | null; turn_sign?: null }) {
  const { error } = await db().from('meetings').update(row).eq('id', meetingId);
  if (error) throw error;
}

const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];

/** Puts a card up: the tutor's own question, or else a ready one for the class level. */
export async function newCard(tutorId: string, meetingId: string, question?: string) {
  const meeting = await tutorsRoom(tutorId, meetingId);
  let card: Card;
  if (question !== undefined) {
    const text = question.trim();
    if (!text || text.length > 200) throw new AppError('Type a question of 1 to 200 characters');
    card = cardFor(text);
  } else {
    if (meeting.language !== 'English') throw new AppError('Ready cards are in English only. Type your own question.');
    card = pick((CARDS[meeting.level] ?? CARDS.B1).filter((c) => c.question !== meeting.card?.question));
  }
  // the turn is left alone, so a new card cannot hand it back to someone who passed
  await setCard(meetingId, { card });
  const { error } = await db().from('meetings').update({ turn_sign: null }).eq('id', meetingId).eq('turn_sign', 'help');
  if (error) throw error;
}

export async function clearCard(tutorId: string, meetingId: string) {
  await tutorsRoom(tutorId, meetingId);
  await setCard(meetingId, { card: null, speaker_id: null, turn_at: null, turn_sign: null });
}

/** Gives the turn to a student in the room with the fewest so far, not the same one twice running. */
export async function nextSpeaker(tutorId: string, meetingId: string, presentIds: string[]) {
  const meeting = await tutorsRoom(tutorId, meetingId);
  const { data, error } = await db().from('signups').select('user_id, turns').eq('meeting_id', meetingId).eq('status', 'joined');
  if (error) throw error;
  let here = data.filter((s) => presentIds.includes(s.user_id));
  if (!here.length) throw new AppError('No student is in the room yet');
  if (here.length > 1) here = here.filter((s) => s.user_id !== meeting.speaker_id);
  const fewest = Math.min(...here.map((s) => s.turns));
  const next = pick(here.filter((s) => s.turns === fewest));
  // ponytail: read then write; only the one tutor deals turns, so nothing competes for this count
  const counted = await db().from('signups').update({ turns: next.turns + 1 }).eq('meeting_id', meetingId).eq('user_id', next.user_id);
  if (counted.error) throw counted.error;
  await setCard(meetingId, { speaker_id: next.user_id, turn_at: new Date().toISOString(), turn_sign: null });
}

/** Seconds of speech counted in the student's browser. False when they were not kept, so the browser holds on to them. */
export const addSpeech = (userId: string, meetingId: string, seconds: number) =>
  rpc<boolean>('add_speech', { p_user: userId, p_meeting: meetingId, p_seconds: Math.round(Number(seconds)) || 0 });

/** The speaker asks the tutor for help, or passes. One update that needs the turn to still be theirs, so a late tap changes nothing. */
export async function signTurn(userId: string, meetingId: string, sign: 'help' | 'pass') {
  // removing a student leaves the turn on the class, so the seat is checked too
  const seat = (await listSignups(meetingId)).find((s) => s.user_id === userId);
  if (seat?.status !== 'joined') throw new AppError('You are not in this class');
  const { data, error } = await db()
    .from('meetings')
    .update({ turn_sign: sign })
    .eq('id', meetingId)
    .eq('speaker_id', userId)
    .in('status', ['scheduled', 'live'])
    .or('turn_sign.is.null,turn_sign.eq.help')
    .select('id');
  if (error) throw error;
  if (!data.length) throw new AppError('It is not your turn now');
}
