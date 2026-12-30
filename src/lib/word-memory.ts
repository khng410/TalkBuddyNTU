import 'server-only';
import { createHash } from 'node:crypto';
import { db } from './db';
import { AppError } from './errors';
import { attendedClasses } from './letter';
import { tookPart } from './memo';
import { markPractised, practiceCards, type PracticeCard } from './practice';
import { dayVN } from './time';
import { coral, isDue, known, waiting, wordReef, type Memory, type Word } from './word-reef';

const NEWEST = 50;

/** Names a line without keeping its text: a line the tutor changes gets another key, so it counts as new. */
export const cardKey = ({ kind, front, back }: PracticeCard) => createHash('sha256').update(JSON.stringify([kind, front, back])).digest('hex').slice(0, 32);

/** `learned`: when it was first known; null for a new word, and for one from before the site wrote it down. */
type Kept = Word & { learned: string | null };

/** The words of these classes (at most 50, see below), with what this student remembers of each. */
async function wordsOf(userId: string, ids: string[]) {
  const [notes, seats, memory] = await Promise.all([
    db().from('tutor_notes').select('meeting_id, words, mistakes').in('meeting_id', ids),
    db().from('signups').select('meeting_id, practised_at').eq('user_id', userId).in('meeting_id', ids),
    // an answer has at most 1000 rows, and 50 classes of 20 words can fill that: half of them at a time
    Promise.all([ids.slice(0, NEWEST / 2), ids.slice(NEWEST / 2)].map((half) => db().from('word_memory').select('meeting_id, card, step, due, learned_at').eq('user_id', userId).in('meeting_id', half))),
  ]);
  const failed = notes.error ?? seats.error ?? memory[0].error ?? memory[1].error;
  if (failed) throw failed;
  const rows = memory.flatMap((half) => half.data as ({ meeting_id: string; card: string; learned_at: string | null } & Memory)[]);
  return new Map(
    ids.map((id) => {
      const mine = new Map(rows.filter((r) => r.meeting_id === id).map((r) => [r.card, { step: r.step, due: r.due, learned: r.learned_at }]));
      const practised = seats.data!.find((s) => s.meeting_id === id)?.practised_at;
      // practised before the reef remembered single words: all of them known from that day
      const before = practised && !mine.size ? { ...waiting(1, dayVN(new Date(practised))), learned: practised } : { step: 0, due: null, learned: null };
      // by key: the same line written twice is one word
      const words = new Map(practiceCards(notes.data!.find((n) => n.meeting_id === id)).map((c) => [cardKey(c), c]));
      return [id, { practised, stored: mine.size > 0, words: [...words].map(([key, c]): Kept => ({ ...c, key, ...(mine.get(key) ?? before) })) }];
    }),
  );
}

/** The reef of one student; null when no class they came to has words or mistakes in its notes. */
export async function reefFor(userId: string, now = new Date()) {
  const classes = (await attendedClasses(userId)).slice(0, NEWEST);
  if (!classes.length) return null;
  const words = await wordsOf(userId, classes.map((c) => c.id));
  const written = classes.map(({ id, topic }) => ({ id, topic, words: words.get(id)!.words })).filter((c) => c.words.length);
  return written.length ? wordReef(written, dayVN(now)) : null;
}

/** When each word this student knows was learned, in all their classes; null when the day is not known. The same word in two classes is one word. */
export async function learnedWords(userId: string) {
  const ids = (await attendedClasses(userId)).map((c) => c.id);
  const groups = Array.from({ length: Math.ceil(ids.length / NEWEST) }, (_, i) => ids.slice(i * NEWEST, (i + 1) * NEWEST));
  const known = (await Promise.all(groups.map((g) => wordsOf(userId, g)))).flatMap((g) => [...g.values()].flatMap((c) => c.words)).filter((w) => w.kind === 'word' && w.step > 0);
  const first = new Map<string, string | null>();
  // an unknown day is from before the site kept days, so it is the earliest
  for (const { key, learned } of known) {
    const before = first.get(key);
    if (before === undefined || learned === null || (before !== null && learned < before)) first.set(key, learned);
  }
  return [...first.values()];
}

async function asStudent(userId: string, meetingId: string) {
  const meeting = await tookPart(userId, meetingId);
  if (meeting.tutor_id === userId) throw new AppError('The word reef is for classes you came to as a student');
  return meeting;
}

const row = (userId: string, meetingId: string, { key, step, due, learned }: Pick<Kept, 'key' | 'step' | 'due' | 'learned'>) => ({ user_id: userId, meeting_id: meetingId, card: key, step, due, learned_at: learned });

/** "I know it" on one card. A card that is not due changes nothing, so a repeated tap is harmless. Answers with the coral as it is now. */
export async function knowWord(userId: string, meetingId: string, key: string, atOnce: boolean, now = new Date()) {
  const { topic } = await asStudent(userId, meetingId);
  const today = dayVN(now);
  const { practised, stored, words } = (await wordsOf(userId, [meetingId])).get(meetingId)!;
  const word = words.find((w) => w.key === key);
  if (!word) throw new AppError('Your tutor changed this line. Stop here and start again to get the new one.');
  if (isDue(word, today)) {
    // the first row of a class practised before the reef: write down the others too, or they would turn into new words
    if (practised && !stored) {
      const { error } = await db().from('word_memory').upsert(words.map((w) => row(userId, meetingId, w)), { ignoreDuplicates: true });
      if (error) throw error;
    }
    const next = known(word, atOnce, today);
    const { error } = word.step
      ? // only from the step just read: of two taps at once, one counts
        await db().from('word_memory').update(next).match({ user_id: userId, meeting_id: meetingId, card: key, step: word.step })
      : await db().from('word_memory').upsert(row(userId, meetingId, { key, ...next, learned: now.toISOString() }), { ignoreDuplicates: true });
    if (error) throw error;
    Object.assign(word, next);
  }
  // nothing new is left: the reminder on the Classes page goes away
  if (!practised && words.every((w) => w.step > 0)) await markPractised(userId, meetingId);
  return coral({ id: meetingId, topic, words }, today);
}

/** "Again" on a word that had come back: it starts over, and is still due today. A new word simply stays new. */
export async function againWord(userId: string, meetingId: string, key: string, now = new Date()) {
  await asStudent(userId, meetingId);
  const today = dayVN(now);
  const { error } = await db().from('word_memory').update({ step: 1, due: today }).match({ user_id: userId, meeting_id: meetingId, card: key }).gt('step', 1).lte('due', today);
  if (error) throw error;
}

/** Whether a word of this class is new or has come back. */
export async function anyDue(userId: string, meetingId: string, now = new Date()) {
  return (await wordsOf(userId, [meetingId])).get(meetingId)!.words.some((w) => isDue(w, dayVN(now)));
}

/** Went through all the cards on the class page. There "Again" is not told apart, so a word that came back waits the same time once more. */
export async function practisedAll(userId: string, meetingId: string, now = new Date()) {
  await asStudent(userId, meetingId);
  const today = dayVN(now);
  const { words } = (await wordsOf(userId, [meetingId])).get(meetingId)!;
  if (words.length) {
    const { error } = await db().from('word_memory').upsert(words.map((w) => row(userId, meetingId, { key: w.key, learned: w.step ? w.learned : now.toISOString(), ...(isDue(w, today) ? waiting(Math.max(1, w.step), today) : { step: w.step, due: w.due }) })));
    if (error) throw error;
  }
  await markPractised(userId, meetingId);
}
