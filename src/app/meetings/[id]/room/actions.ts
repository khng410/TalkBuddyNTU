'use server';
import { logRefusal } from '@/lib/audit';
import { requireUser } from '@/lib/auth';
import { AppError } from '@/lib/errors';
import { listChat, saveStudentNote, saveTutorNotes, sendChat, type Notes } from '@/lib/memo';
import { hostAction, type HostAction } from '@/lib/host-actions';
import { addSpeech, clearCard, lowerHand, newCard, nextSpeaker, raiseHand, roomState, signTurn, type RoomState } from '@/lib/room';
import { said } from '@/lib/lang-server';
import { currentUserId } from '@/lib/session';

type Result = { state?: RoomState; error?: string };

async function refused(e: unknown, meetingId: string) {
  if (!(e instanceof AppError)) throw e;
  await logRefusal(await currentUserId(), `/meetings/${meetingId}/room`, e.message);
  return { error: await said(e.message) };
}

/** Runs one thing and returns the room as it then is. */
async function then(meetingId: string, run: (userId: string) => Promise<unknown>): Promise<Result> {
  try {
    const { id } = await requireUser();
    await run(id);
    return { state: await roomState(id, meetingId) };
  } catch (e) {
    return refused(e, meetingId);
  }
}

export async function host(meetingId: string, action: HostAction) {
  return then(meetingId, (id) => hostAction(id, meetingId, action));
}
export async function hand(meetingId: string, raised: boolean) {
  return then(meetingId, (id) => (raised ? raiseHand : lowerHand)(id, meetingId));
}
export async function turn(meetingId: string, sign: 'help' | 'pass') {
  return then(meetingId, (id) => signTurn(id, meetingId, sign === 'pass' ? 'pass' : 'help'));
}

/** Whether it was stored. Never an error: counting must not disturb the class. */
export async function spoke(meetingId: string, seconds: number) {
  try {
    return await addSpeech((await requireUser()).id, meetingId, seconds);
  } catch (e) {
    if (!(e instanceof AppError)) console.error('speech', e);
    return false;
  }
}

async function keep(meetingId: string, run: (userId: string) => Promise<unknown>): Promise<{ error?: string }> {
  try {
    await run((await requireUser()).id);
    return {};
  } catch (e) {
    return refused(e, meetingId);
  }
}
// what the browser sends is not to be trusted to have the right shape
const asNotes = (n: Notes): Notes => ({ words: String(n?.words ?? ''), mistakes: String(n?.mistakes ?? ''), practise: String(n?.practise ?? '') });
const few = <T>(list: T[]) => (Array.isArray(list) ? list.slice(0, 10) : []);

/** `known`: the texts this page may already have stored; anything else there was written elsewhere. */
export async function keepTutorNotes(meetingId: string, notes: Notes, known: Notes[]) {
  return keep(meetingId, (id) => saveTutorNotes(id, meetingId, asNotes(notes), few(known).map(asNotes)));
}
export async function keepMyNote(meetingId: string, text: string, known: string[]) {
  return keep(meetingId, (id) => saveStudentNote(id, meetingId, String(text), few(known).map(String)));
}

export type Deal = { type: 'new' } | { type: 'own'; question: string } | { type: 'next'; present: string[] } | { type: 'clear' };

export async function card(meetingId: string, deal: Deal) {
  return then(meetingId, (id) => {
    if (deal.type === 'next') return nextSpeaker(id, meetingId, deal.present);
    if (deal.type === 'clear') return clearCard(id, meetingId);
    return newCard(id, meetingId, deal.type === 'own' ? String(deal.question) : undefined);
  });
}
export async function state(meetingId: string) {
  return then(meetingId, async () => {});
}

async function messagesAfter(meetingId: string, run: (userId: string) => Promise<unknown>) {
  try {
    const { id } = await requireUser();
    await run(id);
    return { messages: await listChat(id, meetingId) };
  } catch (e) {
    if (e instanceof AppError) return { error: await said(e.message) };
    throw e;
  }
}
export async function chat(meetingId: string) {
  return messagesAfter(meetingId, async () => {});
}
export async function say(meetingId: string, text: string) {
  return messagesAfter(meetingId, (id) => sendChat(id, meetingId, text));
}
