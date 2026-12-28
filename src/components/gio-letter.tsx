'use client';
import { LoaderCircle } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { openLetterAction } from '@/app/my-meetings/actions';
import type { Letter, Step } from '@/lib/letter';
import { formatDay, dayVN } from '@/lib/time';
import { BottleScene } from './bottle';
import { Fold } from './fold';
import { Button } from './ui/button';

const big = 'h-11 rounded-full px-5 font-bold';
const coral = `${big} bg-cta text-cta-foreground hover:bg-cta/85`;
const LOST = 'The letter did not reach us. Check your internet and try again.';
const written = (letter: Letter) => formatDay(dayVN(new Date(letter.createdAt)));

// the page draws this anew when the letter arrives; this remembers that it was opened just now, by hand
let justOpened = false;

/** Gió's weekly letter: sealed in a bottle until it is opened, then a sheet of paper, with the older ones under it. */
export function GioLetter({ current, older, step, name, asked }: { current: Letter | null; older: Letter[]; step: Step | null; name: string; asked: boolean }) {
  return (
    <>
      {current ? <Opened letter={current} step={step} name={name} /> : <Sealed asked={asked} />}
      {older.length > 0 && (
        <Fold title={`Older letters (${older.length})`} hint={`The last one: ${written(older[0])}`}>
          <div className="grid gap-4">{older.map((l) => <Paper key={l.week} letter={l} name={name} />)}</div>
        </Fold>
      )}
    </>
  );
}

function Sealed({ asked }: { asked: boolean }) {
  const [question, setQuestion] = useState(false);
  const [writing, setWriting] = useState(false);
  const [error, setError] = useState('');
  const place = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (question) place.current?.focus();
  }, [question]);

  async function open(ai?: boolean) {
    if (writing) return;
    setWriting(true);
    setError('');
    justOpened = true;
    const r: { error?: string } = await openLetterAction(ai).catch(() => ({ error: LOST }));
    if (r.error) {
      justOpened = false;
      setError(r.error);
    }
    setWriting(false);
  }
  const tap = () => (asked ? void open() : setQuestion(true));

  return (
    <div className="bg-card my-4 overflow-hidden rounded-2xl border">
      {/* gone once tapped, so that both answers fit on a phone without scrolling */}
      {!question && <BottleScene calm label="Open Gió’s letter" onTap={tap} />}
      <div ref={place} tabIndex={-1} className="grid gap-3 p-5 outline-none">
        {question ? (
          <>
            <h2 className="m-0">May an AI help Gió write to you?</h2>
            <p className="m-0 max-w-prose">
              Gió can look at your classes and tell you what she notices. For that we send some facts to an AI, through a service called OpenRouter: your class topics and levels,
              how often you came, and the words and mistakes your tutors wrote down.
            </p>
            <p className="m-0 max-w-prose">
              We never send your name, email, private notes or chat. We use only AI companies that promise not to keep the facts or train on them. A tutor’s note could still have a name in it. You can change this in Settings.{' '}
              <Link href="/privacy">Privacy</Link>
            </p>
            <div className="flex flex-wrap gap-3">
              <Button className={coral} disabled={writing} onClick={() => open(true)}>Yes, let the AI help</Button>
              <Button variant="outline" className={big} disabled={writing} onClick={() => open(false)}>No, Gió alone</Button>
            </div>
          </>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="m-0">A letter from Gió</h2>
              <p className="text-muted-foreground m-0">What she noticed in your classes, and one small dare for this week.</p>
            </div>
            <Button className={coral} disabled={writing} onClick={tap}>Open the letter</Button>
          </div>
        )}
        <p role="status" className="m-0 flex items-center gap-2 empty:hidden">
          {writing && <><LoaderCircle aria-hidden="true" className="size-5 animate-spin" /> Gió is writing. This can take a few seconds.</>}
        </p>
        {error && <p role="alert" className="error m-0">{error}</p>}
      </div>
    </div>
  );
}

/** This week's letter: open when it has just been written, folded to its dare on later visits. */
function Opened({ letter, step, name }: { letter: Letter; step: Step | null; name: string }) {
  const [fresh] = useState(() => justOpened);
  const paper = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (fresh) paper.current?.focus();
    justOpened = false;
  }, [fresh]);
  const sheet = <Paper letter={letter} name={name} step={step} />;
  if (fresh) return <div ref={paper} tabIndex={-1} className="gio-say my-4 outline-none">{sheet}</div>;
  return <Fold title="Gió’s letter this week" hint={letter.body.dare}>{sheet}</Fold>;
}

function Paper({ letter, name, step }: { letter: Letter; name: string; step?: Step | null }) {
  const { opening, noticed, mistake, dare } = letter.body;
  return (
    <article className="mx-auto grid max-w-2xl gap-4 rounded-xl bg-[#fff3d6] p-5 text-[#14213d] sm:p-8 dark:bg-[#102a45] dark:text-[#f3ead2]">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <p className="m-0 text-xl font-bold wrap-anywhere">Dear {name},</p>
        <p className="m-0 text-sm opacity-85">{written(letter)}</p>
      </div>
      <p className="m-0 max-w-prose">{opening}</p>
      <p className="m-0 max-w-prose wrap-anywhere">{noticed}</p>
      {mistake && (
        <div className="max-w-prose">
          <h3 className="mt-0 mb-1 text-base">A mistake to catch</h3>
          <p className="m-0 text-lg font-semibold wrap-anywhere">{mistake.line}</p>
          <p className="m-0 mt-1">{mistake.why}</p>
        </div>
      )}
      <div className="max-w-prose">
        <h3 className="mt-0 mb-1 text-base">Your dare this week</h3>
        <p className="m-0 wrap-anywhere">{dare}</p>
      </div>
      {step && (
        <div><Button asChild className={coral}><Link href={step.href}>{step.label}</Link></Button></div>
      )}
      <p className="m-0 font-bold">Gió</p>
      {letter.byAi && <p className="m-0 text-sm opacity-85">An AI wrote part of this from your class facts. It can be wrong; ask your tutor if you are not sure.</p>}
    </article>
  );
}
