'use client';
import { Gift, Mic, Square } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from 'react';
import { challengeAction, type Outcome } from '@/app/events/actions';
import { CARDS } from '@/lib/cards';
import type { Question, Task } from '@/lib/challenge';
import { done as flash } from './done';
import { Button } from './ui/button';

/** How long one has to speak for the tick. */
const SPEAK_SECONDS = 30;
const button = 'h-11 px-4';
const LEVEL_KEY = 'speak-level';
/** The level chosen last time, on this device; the server, which cannot know it, draws B1. */
const useSavedLevel = () => useSyncExternalStore(() => () => {}, () => localStorage.getItem(LEVEL_KEY) ?? 'B1', () => 'B1');
const NONE: number[] = [];

/** One dot a tick and the gift as the seventh. The words beside them say the same. */
function Ticks({ ticks }: { ticks: number }) {
  return (
    <p className="m-0 flex items-center gap-2 font-semibold tabular-nums">
      {ticks} of 7 ticks
      <span aria-hidden="true" className="flex items-center gap-1">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className={`size-3 rounded-full border ${i < ticks ? 'bg-primary border-primary' : 'border-muted-foreground'}`} />
        ))}
        <Gift className={`size-4 ${ticks >= 7 ? 'text-primary' : 'text-muted-foreground'}`} />
      </span>
    </p>
  );
}

/** Records in the browser, plays back, and only then offers the tick. Nothing is uploaded. */
function Speak({ day, onDone, onRefused, onRecording, busy }: { day: number; onDone: () => void; onRefused: () => void; onRecording: (on: boolean) => void; busy: boolean }) {
  const saved = useSavedLevel();
  const [chosen, setLevel] = useState('');
  const level = chosen || (saved in CARDS ? saved : 'B1');
  const [seconds, setSeconds] = useState(0);
  const [recording, setRecording] = useState(false);
  const [sound, setSound] = useState('');
  const recorder = useRef<MediaRecorder | null>(null);
  const card = CARDS[level][day % CARDS[level].length];

  useEffect(() => {
    if (!recording) return;
    const started = Date.now();
    const clock = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 500);
    return () => clearInterval(clock);
  }, [recording]);
  // leaving the page gives the microphone back
  useEffect(() => () => recorder.current?.stream.getTracks().forEach((t) => t.stop()), []);
  useEffect(() => () => URL.revokeObjectURL(sound), [sound]);

  async function start() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const made = new MediaRecorder(stream);
      const parts: Blob[] = [];
      made.ondataavailable = (e) => parts.push(e.data);
      made.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setSound(URL.createObjectURL(new Blob(parts, { type: made.mimeType })));
      };
      recorder.current = made;
      made.start();
      setSeconds(0);
      setSound('');
      setRecording(true);
      onRecording(true);
    } catch {
      onRefused();
    }
  }
  const stop = () => {
    recorder.current?.stop();
    setRecording(false);
    onRecording(false);
  };
  /** Another level is another card, so what was said about the old one is dropped. */
  const choose = (next: string) => {
    localStorage.setItem(LEVEL_KEY, next);
    setLevel(next);
    setSound('');
  };
  const short = sound !== '' && seconds < SPEAK_SECONDS;
  const tooShort = `That was ${seconds} seconds. Speak for at least ${SPEAK_SECONDS}.`;

  return (
    <div className="grid justify-items-start gap-3">
      <label>
        Level{' '}
        <select value={level} disabled={recording} onChange={(e) => choose(e.target.value)}>
          {Object.keys(CARDS).map((l) => <option key={l}>{l}</option>)}
        </select>
      </label>
      <div>
        <p className="m-0 text-lg font-bold">{card.question}</p>
        <p className="text-muted-foreground m-0">{card.starters.join(' · ')}</p>
      </div>
      {recording ? (
        <Button type="button" className={button} onClick={stop}>
          <Square aria-hidden="true" /> Stop <span className="tabular-nums">({seconds} of {SPEAK_SECONDS} s)</span>
        </Button>
      ) : (
        <Button type="button" variant={sound ? 'outline' : 'default'} className={button} onClick={start}>
          <Mic aria-hidden="true" /> {sound ? 'Record again' : 'Start recording'}
        </Button>
      )}
      {sound && <audio controls src={sound} className="w-full max-w-sm" />}
      {sound && !short && <Button type="button" className={button} disabled={busy} onClick={onDone}>Get my tick</Button>}
      {/* always here, or a screen reader may not read what is put in it */}
      <p role="status" className={short ? 'm-0' : 'sr-only'}>
        {short ? tooShort : recording ? 'Recording.' : sound ? 'Recording ready. You can get your tick.' : ''}
      </p>
    </div>
  );
}

function Quiz({ questions, wrong, onDone, busy }: { questions: Question[]; wrong: number[]; onDone: (answers: string[]) => void; busy: boolean }) {
  // a mark goes as soon as its answer is changed
  const [changed, setChanged] = useState(NONE);
  const marked = wrong.filter((i) => !changed.includes(i));
  const form = useRef<HTMLFormElement>(null);
  // after a check, take the reader to the first wrong one, which may be off the screen
  useEffect(() => {
    if (wrong.length) form.current?.querySelector<HTMLInputElement>(`input[name="q${wrong[0]}"]`)?.focus();
  }, [wrong]);

  return (
    <form ref={form} className="m-0 grid justify-items-start gap-4" onSubmit={(e) => {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      setChanged(NONE);
      onDone(questions.map((_, i) => String(data.get(`q${i}`))));
    }}>
      {questions.map((q, i) => (
        <fieldset key={q.text} className="m-0 grid w-full gap-1 border-0 p-0" aria-describedby={marked.includes(i) ? `q${i}-wrong` : undefined}
          onChange={() => setChanged((was) => [...was, i])}>
          <legend className="mb-1 p-0 font-semibold">{q.text}</legend>
          {q.options.map((o) => (
            <label key={o} className="flex min-h-11 cursor-pointer items-center gap-2">
              <input type="radio" name={`q${i}`} value={o} required className="scroll-my-24" /> {o}
            </label>
          ))}
          {marked.includes(i) && <p id={`q${i}-wrong`} className="text-destructive m-0 text-sm font-semibold">Not this one. Try again.</p>}
        </fieldset>
      ))}
      <p role="alert" className={marked.length ? 'text-destructive m-0 font-semibold' : 'sr-only'}>
        {marked.length > 0 && `${marked.length} of 3 answers ${marked.length === 1 ? 'is' : 'are'} not right yet.`}
      </p>
      <Button type="submit" className={button} disabled={busy}>Check my answers</Button>
    </form>
  );
}

const titles: Record<Task, string> = { speak: 'Speak for 30 seconds', quiz: 'Answer 3 questions', book: 'Book a class today' };

export function ChallengeCard({ task, day, ticks, done, booked, questions }: { task: Task; day: number; ticks: number; done: boolean; booked: boolean; questions: Question[] }) {
  const [recording, setRecording] = useState(false);
  const [instead, setInstead] = useState(false);
  const [micOff, setMicOff] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>();
  const [busy, start] = useTransition();
  const showing = instead ? 'quiz' : task;
  const send = (attempt: Parameters<typeof challengeAction>[0]) =>
    start(async () => {
      try {
        const answer = await challengeAction(attempt);
        setOutcome(answer);
        if ('gift' in answer) flash();
      } catch {
        setOutcome({ error: 'That did not reach us. Check your connection and try again.' });
      }
    });
  const gift = outcome && 'gift' in outcome ? outcome.gift : null;

  return (
    <section id="challenge" className="bg-card text-card-foreground grid scroll-mt-24 content-start gap-3 rounded-2xl border p-5 shadow-md">
      <h2 className="m-0">Today’s challenge</h2>
      <div>
        <Ticks ticks={ticks} />
        <p className="text-muted-foreground m-0 text-sm">
          {ticks >= 7
            ? 'All 7 ticks are in, but there is no new legendary item for you yet. It comes with your next challenge after one is added.'
            : '7 ticks give you a random legendary item. One a day; missing a day costs nothing.'}
        </p>
      </div>
      <div role="status" className={gift || (outcome && 'error' in outcome) ? undefined : 'sr-only'}>
        {gift && (
          <p className="m-0 font-bold">
            You got {gift}! <Link href="/profile" className="inline-block py-2 underline underline-offset-2">Wear it on your profile</Link>
          </p>
        )}
        {outcome && 'error' in outcome && <p className="text-destructive m-0 font-semibold">{outcome.error}</p>}
      </div>
      {done ? (
        <p className="m-0">Done for today. Come back tomorrow for the next one.</p>
      ) : (
        <>
          <h3 className="m-0 text-base">{titles[showing]}</h3>
          {/* hidden, not removed, so a recording is still there on the way back */}
          {task === 'speak' && (
            <div hidden={instead}>
              <Speak day={day} busy={busy} onDone={() => send({ task: 'speak' })} onRefused={() => setMicOff(true)} onRecording={setRecording} />
            </div>
          )}
          {showing === 'speak' && micOff && <p role="alert" className="m-0">Your microphone is blocked. Allow it in the browser, or do the quiz instead.</p>}
          {showing === 'quiz' && <Quiz questions={questions} busy={busy} wrong={outcome && 'wrong' in outcome ? outcome.wrong : NONE} onDone={(answers) => send({ task: 'quiz', answers })} />}
          {showing === 'book' && (booked ? (
            <div className="grid justify-items-start gap-2">
              <p className="m-0">You booked a class today.</p>
              <Button type="button" className={button} disabled={busy} onClick={() => send({ task: 'book' })}>Get my tick</Button>
            </div>
          ) : (
            <div className="grid justify-items-start gap-2">
              <p className="m-0">Book a seat, then come back here for your tick.</p>
              <Button asChild className={button}><Link href="/meetings">Find a class</Link></Button>
            </div>
          ))}
          {task !== 'quiz' && (
            <Button type="button" variant="link" className="h-11 justify-self-start px-0" disabled={recording} onClick={() => { setInstead(!instead); setOutcome(undefined); }}>
              {instead ? `Back to “${titles[task]}”` : 'Do the quiz instead'}
            </Button>
          )}
        </>
      )}
    </section>
  );
}
