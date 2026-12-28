import 'server-only';
import { db } from './db';
import { tookPart, type Notes } from './memo';

/** One thing to say aloud. `back` is what the tap shows; empty when the tutor wrote a line with nothing to hide. */
export type PracticeCard = { kind: 'word' | 'mistake'; front: string; back: string };

const MOST = 20;
/** Between the two halves of a line, the surest sign first. A time (10:30) or a link is not split. */
const separators = [/[-=]+>|→|⇒/, /=/, /:(?!\d|\/\/)/, /\s[-–—]\s/];

function split(line: string): [string, string] {
  for (const separator of separators) {
    const found = separator.exec(line);
    if (!found) continue;
    const front = line.slice(0, found.index).trim();
    const back = line.slice(found.index + found[0].length).trim();
    // half a pair has nothing to hide
    return front && back ? [front, back] : [front || back, ''];
  }
  return [line, ''];
}

const read = (kind: PracticeCard['kind'], text: string): PracticeCard[] =>
  text
    .split('\n')
    .map((line) => line.trim().replace(/^(?:[-*•–]|\d+[.)])\s+/, ''))
    .filter((line) => /[\p{L}\p{N}]/u.test(line))
    .map((line) => {
      const [front, back] = split(line);
      return { kind, front, back };
    });

/** The tutor's words and mistakes as cards, one for each line. */
export function practiceCards(notes: Pick<Notes, 'words' | 'mistakes'> | null | undefined): PracticeCard[] {
  if (!notes) return [];
  const words = read('word', notes.words);
  const mistakes = read('mistake', notes.mistakes);
  // a long list of words leaves room for up to 10 mistakes
  return [...words.slice(0, MOST - Math.min(mistakes.length, MOST / 2)), ...mistakes].slice(0, MOST);
}

/** The newest class of the last 7 days this student came to and has not finished practising from. */
export async function toPractise(userId: string): Promise<{ id: string; topic: string; cards: number } | null> {
  const { data, error } = await db()
    .from('signups')
    .select('meetings!inner(id, topic, ended_at, tutor_notes(words, mistakes))')
    .eq('user_id', userId)
    .eq('status', 'joined')
    .is('practised_at', null)
    .eq('meetings.status', 'ended')
    .gte('meetings.ended_at', new Date(Date.now() - 7 * 24 * 3600_000).toISOString());
  if (error) throw error;
  const classes = (data as unknown as { meetings: { id: string; topic: string; ended_at: string; tutor_notes: Notes | null } }[])
    .map(({ meetings: m }) => ({ id: m.id, topic: m.topic, endedAt: Date.parse(m.ended_at), cards: practiceCards(m.tutor_notes).length }))
    .filter((m) => m.cards > 0)
    .sort((a, b) => b.endedAt - a.endedAt);
  if (!classes.length) return null;
  const came = await db().from('attendance').select('meeting_id').eq('user_id', userId).not('joined_at', 'is', null).in('meeting_id', classes.map((m) => m.id));
  if (came.error) throw came.error;
  const there = new Set(came.data.map((a) => a.meeting_id));
  const next = classes.find((m) => there.has(m.id));
  return next ? { id: next.id, topic: next.topic, cards: next.cards } : null;
}

/** Went through all the cards. It brings no points: those come only from attendance. */
export async function markPractised(userId: string, meetingId: string) {
  await tookPart(userId, meetingId);
  const { error } = await db().from('signups').update({ practised_at: new Date().toISOString() }).eq('meeting_id', meetingId).eq('user_id', userId);
  if (error) throw error;
}
