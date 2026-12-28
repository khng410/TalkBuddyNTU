'use client';
import { Check, ChevronDown, LoaderCircle, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { openLetterAction } from '@/app/my-meetings/actions';
import type { Letter, Step } from '@/lib/letter';
import { formatDay, dayVN } from '@/lib/time';
import { BottleScene } from './bottle';
import { Fold } from './fold';
import { Gull } from './gull';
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
          <div className="divide-y">
            {older.map((l) => (
              <article key={l.week} className="grid gap-4 py-6 first:pt-0 last:pb-0">
                <h3 className="m-0">{written(l)}</h3>
                <Words letter={l} />
                <div className="max-w-prose">
                  <h4 className="mt-0 mb-1 text-base font-bold">The dare</h4>
                  <p className="m-0 wrap-anywhere">{l.body.dare}</p>
                </div>
              </article>
            ))}
          </div>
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
              Gió can look at your classes and tell you what she notices. For that we send some facts to an AI, through Vercel: your class topics and levels,
              how often you came, and the words and mistakes your tutors wrote down.
            </p>
            <p className="m-0 max-w-prose">
              We never send your name, email, private notes or chat. The facts are not used to train AI. A tutor’s note could still have a name in it. You can change this in Settings.{' '}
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

/** This week's letter on one sheet: the words fold away on later visits, the slip with the dare always stays. */
function Opened({ letter, step, name }: { letter: Letter; step: Step | null; name: string }) {
  const [fresh] = useState(() => justOpened);
  const paper = useRef<HTMLElement>(null);
  useEffect(() => {
    if (fresh) paper.current?.focus();
    justOpened = false;
  }, [fresh]);
  return (
    <article
      ref={paper}
      tabIndex={-1}
      aria-label="Gió’s letter this week"
      className={`group/sheet my-4 rounded-2xl bg-[#fff3d6] text-[#14213d] shadow-md outline-none lg:has-[details[open]]:grid lg:has-[details[open]]:grid-cols-[minmax(0,1fr)_22rem] dark:bg-[#102a45] dark:text-[#f3ead2] ${fresh ? 'gio-say' : ''}`}
    >
      <details open={fresh} className="group p-5 sm:p-7">
        <summary className="focus-visible:ring-ring/50 -m-2 flex min-h-11 cursor-pointer list-none items-center gap-3 rounded-xl p-2 outline-none focus-visible:ring-3 [&::-webkit-details-marker]:hidden">
          <Gull pose="wait" className="size-12 shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block text-xl font-bold wrap-anywhere">Dear {name},</span>
            <span className="block text-sm opacity-85">
              <span className="group-open:hidden">Read Gió’s letter again, </span>
              {written(letter)}
            </span>
          </span>
          <ChevronDown aria-hidden="true" className="size-6 shrink-0 transition-transform duration-300 group-open:rotate-180" />
        </summary>
        <div className="mt-5 grid gap-5">
          <Words letter={letter} />
        </div>
      </details>
      {/* the slip to tear off: beside the open letter on a laptop, under the folded one */}
      <section className="flex flex-col items-start gap-4 border-t-2 border-dashed border-[#14213d]/30 p-5 sm:p-7 lg:flex-row lg:items-center lg:justify-between lg:gap-8 lg:group-has-[details[open]]/sheet:flex-col lg:group-has-[details[open]]/sheet:items-start lg:group-has-[details[open]]/sheet:justify-start lg:group-has-[details[open]]/sheet:gap-4 lg:group-has-[details[open]]/sheet:border-t-0 lg:group-has-[details[open]]/sheet:border-l-2 dark:border-[#f3ead2]/30">
        <div>
          <h2 className="mt-0 mb-2">Your dare this week</h2>
          <p className="m-0 max-w-prose text-lg wrap-anywhere">{letter.body.dare}</p>
        </div>
        {step && <Button asChild className={coral}><Link href={step.href}>{step.label}</Link></Button>}
      </section>
    </article>
  );
}

function Words({ letter }: { letter: Letter }) {
  const { opening, noticed, mistake } = letter.body;
  // kept as one line, "wrong → right"
  const [wrong, right] = mistake?.line.split(' → ') ?? [];
  return (
    <>
      <p className="m-0 max-w-prose">{opening}</p>
      <p className="m-0 max-w-prose wrap-anywhere">{noticed}</p>
      {mistake && (
        <div className="max-w-prose">
          <h3 className="mt-0 mb-2">A mistake to catch</h3>
          <p className="m-0 flex gap-2 wrap-anywhere">
            <X aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
            <span className="min-w-0"><span className="sr-only">Not: </span><span className="line-through decoration-1">{wrong}</span></span>
          </p>
          {right && (
            <p className="m-0 mt-1 flex gap-2 text-lg font-bold wrap-anywhere">
              <Check aria-hidden="true" className="mt-1 size-5 shrink-0" />
              <span className="min-w-0"><span className="sr-only">Say: </span>{right}</span>
            </p>
          )}
          <p className="m-0 mt-3 wrap-anywhere">{mistake.why}</p>
        </div>
      )}
      <p className="m-0 font-bold">Gió</p>
      {letter.byAi && <p className="m-0 max-w-prose text-sm opacity-85">An AI wrote part of this from your class facts. It can be wrong; ask your tutor if you are not sure.</p>}
    </>
  );
}
