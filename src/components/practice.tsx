'use client';
import { useEffect, useRef, useState } from 'react';
import type { PracticeCard } from '@/lib/practice';
import { Gull } from './gull';
import { Section } from './section';
import { Button } from './ui/button';

const big = 'h-11 rounded-full px-5 font-bold';

/** What to do with a card, in words a learner knows. */
const task = ({ kind, back }: PracticeCard) =>
  kind === 'mistake' ? (back ? 'Say it correctly, aloud.' : 'Say a correct sentence with this, aloud.') : back ? 'Say it aloud in a sentence. What does it mean?' : 'Say it aloud in a sentence.';

/** The card itself: what to do, the front, and the back once it is shown. */
export const CardFace = ({ card, shown }: { card: PracticeCard; shown: boolean }) => (
  // tall enough for a short answer, so the buttons stay under the thumb
  <div className="min-h-32 py-3">
    <p className="m-0 text-sm font-semibold">{task(card)}</p>
    <p className="m-0 mt-2 text-xl font-bold wrap-anywhere">{card.front}</p>
    {card.back && shown && (
      <p className="text-primary m-0 mt-2 text-xl font-bold wrap-anywhere"><span className="sr-only">Answer: </span>{card.back}</p>
    )}
  </div>
);

/** One card at a time from the tutor's notes. "Again" puts a card at the back of the pile; the pile ends when every card is known. */
export function Practice({ cards, finished, finish }: { cards: PracticeCard[]; finished: boolean; finish: () => Promise<{ error?: string }> }) {
  // the pile keeps its own cards, so notes the tutor changes meanwhile do not swap the one being read
  const [pile, setPile] = useState(finished ? [] : cards);
  const [shown, setShown] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const place = useRef<HTMLDivElement>(null);
  const [moves, setMoves] = useState(0);
  // the button that was pressed goes away: the reader moves on to what came instead, but not on arrival
  useEffect(() => {
    if (moves) place.current?.focus({ preventScroll: true });
  }, [moves]);

  async function save() {
    setSaving(true);
    // an earlier error stays until this try has worked; offline, the call itself fails
    const result = await finish().catch(() => ({ error: 'We could not save this. Check your internet.' }));
    setError(result.error ?? '');
    setSaving(false);
    // the retry button goes once it has worked
    if (error && !result.error) setMoves((n) => n + 1);
  }
  function go(next: PracticeCard[]) {
    setPile(next);
    setShown(false);
    setMoves((n) => n + 1);
    if (!next.length) void save();
  }
  function restart() {
    setError('');
    setPile(cards);
    setShown(false);
    setMoves((n) => n + 1);
  }

  const card = pile[0];
  return (
    <Section title="Practise">
      <div ref={place} tabIndex={-1} className="outline-none">
        {card ? (
          <>
            <p className="text-muted-foreground m-0 text-sm tabular-nums">{pile.length === 1 ? 'Last card' : `${pile.length} cards left`}</p>
            <CardFace card={card} shown={shown} />
          </>
        ) : (
          <div className="flex items-center gap-4">
            <Gull pose="cheer" className="size-16 shrink-0" />
            <p className="m-0">
              <strong className="block text-lg">Well done!</strong>
              {/* no number: the tutor may have added lines since */}
              You finished practising from this class.
            </p>
          </div>
        )}
      </div>
      {error && <p role="alert" className="error mt-3 mb-0">{error}</p>}
      <div className="mt-3 flex flex-wrap gap-3">
        {card && card.back && !shown ? (
          <Button className={big} onClick={() => { setShown(true); setMoves((n) => n + 1); }}>Show the answer</Button>
        ) : card ? (
          <>
            <Button className={big} onClick={() => go(pile.slice(1))}>I know it</Button>
            <Button variant="outline" className={big} onClick={() => go([...pile.slice(1), card])}>Again</Button>
          </>
        ) : (
          <>
            {error && <Button className={big} disabled={saving} onClick={save}>Try saving again</Button>}
            <Button variant="outline" className={big} disabled={saving} onClick={restart}>Practise again</Button>
          </>
        )}
      </div>
    </Section>
  );
}
