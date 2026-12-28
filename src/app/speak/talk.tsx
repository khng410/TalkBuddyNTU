'use client';
import { Mic, Square, Volume2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { quiet } from '@/components/beat';
import { Gull } from '@/components/gull';
import { useRecorder } from '@/components/recorder';
import { useSay } from '@/components/say';
import { Section } from '@/components/section';
import { Button } from '@/components/ui/button';
import type { Talk as TalkSet, TalkQuestion } from '@/lib/talks';

const big = 'h-11 rounded-full px-5 font-bold';
const coral = 'bg-cta text-cta-foreground hover:bg-cta/85';
/** A recording stops by itself here. */
const MAX_SECONDS = 90;
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** What came instead of the button that was pressed takes the focus, but nothing does on arrival. */
function useFocus<T extends HTMLElement>(on: boolean) {
  const place = useRef<T>(null);
  useEffect(() => {
    if (on) place.current?.focus();
  }, [on]);
  return place;
}

/** Four questions, then two phrases to keep. Nothing is scored or stored. */
export function Talk({ talk, name }: { talk: TalkSet; name: string }) {
  const [step, setStep] = useState(0);
  const count = talk.questions.length;
  if (step === count) return <End phrases={talk.phrases} />;
  return (
    // a new question is a new box: the old one takes its recording, its open microphone and Gió's voice with it
    <Question key={step} question={talk.questions[step]} place={`${name}. Question ${step + 1} of ${count}`} moved={step > 0} last={step === count - 1} onNext={() => setStep(step + 1)} />
  );
}

function Question({ question, place, moved, last, onNext }: { question: TalkQuestion; place: string; moved: boolean; last: boolean; onNext: () => void }) {
  const [open, setOpen] = useState(false);
  const [micOff, setMicOff] = useState(false);
  const [sample, setSample] = useState(false);
  const { recording, seconds, sound, start, stop, clear } = useRecorder({ max: MAX_SECONDS, onOpen: setOpen, onRefused: () => setMicOff(true) });
  const { can, say, hush } = useSay();
  const player = useRef<HTMLAudioElement>(null);
  const heading = useFocus<HTMLHeadingElement>(moved);
  const answer = useFocus<HTMLDivElement>(sample);
  // one coral button: speaking first, then going on
  const spoken = !open && (sound !== '' || sample || micOff);

  function speak() {
    hush();
    player.current?.pause();
    setMicOff(false);
    void start();
  }
  return (
    <Section>
      <p className="text-muted-foreground m-0 text-sm tabular-nums">{place}</p>
      <div className="mt-3 flex items-start gap-4">
        <Gull pose="wait" className="size-16 shrink-0" />
        <h2 ref={heading} tabIndex={-1} className="m-0 min-w-0 text-xl outline-none wrap-anywhere">{question.question}</h2>
      </div>
      {can && (
        <Button variant="outline" className={`${big} mt-3`} disabled={open} onClick={() => { player.current?.pause(); say(question.question); }}>
          <Volume2 aria-hidden="true" /> Listen
        </Button>
      )}
      <p className="mt-5 mb-1 text-sm font-semibold">Ways to start</p>
      <ul className="m-0 grid list-none gap-1 p-0">
        {question.starters.map((s) => <li key={s}>“{s}”</li>)}
      </ul>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button variant={spoken ? 'outline' : 'default'} className={`h-12 min-w-36 rounded-full px-6 text-base font-bold tabular-nums ${spoken ? '' : coral}`} onClick={recording ? stop : speak}>
          {recording ? <><Square aria-hidden="true" className="fill-current" /> Stop {clock(seconds)}</> : <><Mic aria-hidden="true" /> {sound ? 'Say it again' : 'Speak'}</>}
        </Button>
        {!recording && !sound && !sample && !micOff && (
          <Button variant="ghost" className={big} onClick={() => { clear(); setSample(true); }}>{"I can't speak now"}</Button>
        )}
      </div>
      {/* always here, or a screen reader may not read what is put in it */}
      <p role="status" className="sr-only">{recording ? 'Recording.' : sound ? 'Your recording is ready.' : ''}</p>
      {micOff && <p role="alert" className="error mt-3 mb-0">We can’t use your microphone. Check that the browser allows it, or look at the sample answer and go on.</p>}
      {sound && (
        <div className="mt-5">
          <p className="m-0 mb-2 text-sm font-semibold">Your answer</p>
          <audio ref={player} controls src={sound} aria-label="Your answer" className="w-full" onPlay={() => { hush(); quiet('playback', true); }} onPause={() => quiet('playback', false)} />
        </div>
      )}
      {sample && (
        <div ref={answer} tabIndex={-1} className="bg-secondary text-secondary-foreground mt-5 rounded-xl p-4 outline-none">
          <p className="m-0 text-sm font-semibold">A sample answer</p>
          <p className="mt-1 mb-3">{question.sample}</p>
          <p className="m-0 font-semibold">What would you change? Say it again.</p>
        </div>
      )}
      <div className="mt-5 flex flex-wrap gap-3">
        {!sample && !open && (sound || micOff) && <Button variant="outline" className={big} onClick={() => setSample(true)}>Show a sample answer</Button>}
        <Button variant={spoken ? 'default' : 'outline'} className={`${big} ${spoken ? coral : ''}`} onClick={onNext}>{last ? 'Finish' : 'Next question'}</Button>
      </div>
    </Section>
  );
}

function End({ phrases }: { phrases: TalkSet['phrases'] }) {
  const { can, say } = useSay();
  const heading = useFocus<HTMLHeadingElement>(true);
  return (
    <Section>
      <div className="flex items-center gap-4">
        <Gull pose="cheer" className="size-20 shrink-0" />
        <div>
          <h2 ref={heading} tabIndex={-1} className="m-0 outline-none">Well done!</h2>
          <p className="m-0">Here are two phrases to use next time.</p>
        </div>
      </div>
      <ul className="m-0 mt-4 grid list-none gap-2 p-0">
        {phrases.map((p) => (
          <li key={p} className="flex flex-wrap items-center justify-between gap-2">
            <span className="min-w-0 flex-[1_1_12rem] text-lg font-semibold">{p}</span>
            {can && <Button variant="outline" className={big} aria-label={`Listen: ${p}`} onClick={() => say(p)}><Volume2 aria-hidden="true" /> Listen</Button>}
          </li>
        ))}
      </ul>
      <p className="mt-5 mb-3">In a class, a tutor can help you say it even better.</p>
      <div className="flex flex-wrap gap-3">
        <Button asChild className={`${big} ${coral}`}><Link href="/meetings">Find a class</Link></Button>
        <Button asChild variant="outline" className={big}><Link href="/speak">Another topic</Link></Button>
      </div>
    </Section>
  );
}
