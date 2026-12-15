'use client';
import { Fish } from 'lucide-react';
import { useActionState, useState } from 'react';
import { SeaAnimal } from '@/components/animals';
import { ClassFacts } from '@/components/class-facts';
import { ErrorBanner } from '@/components/error-banner';
import { SubmitButton } from '@/components/submit';
import { Badge } from '@/components/ui/badge';
import type { Meeting } from '@/lib/meetings';
import { animalFor } from '@/lib/sea';
import { parseVN, toInputVN } from '@/lib/time';

const languages = ['English', 'Japanese', 'Chinese', 'Korean', 'French'];
const levels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const chip =
  'bg-card hover:border-primary has-checked:border-primary has-checked:bg-accent has-focus-visible:ring-ring/50 relative flex cursor-pointer items-center gap-2 rounded-full border-2 px-3 py-1.5 font-semibold transition has-checked:shadow-md has-focus-visible:ring-3';
// the radio covers its chip unseen, so clicks, keys and the browser's "please pick one" all land on it
const unseen = 'absolute inset-0 m-0 size-full! cursor-pointer opacity-0';

/** One choice from a row of chips, or "Other" and your own words. The form gets it under `name`. */
function Choice({ name, legend, known, value, onChange, picture }: { name: string; legend: string; known: string[]; value: string; onChange: (v: string) => void; picture?: (option: string) => React.ReactNode }) {
  const [other, setOther] = useState(value !== '' && !known.includes(value));
  return (
    <fieldset className="border-0 p-0">
      <legend className="mb-1.5 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {[...known, 'Other'].map((option) => (
          <label key={option} className={chip}>
            <input
              type="radio"
              name={`${name}Pick`}
              required
              className={unseen}
              checked={option === 'Other' ? other : !other && value === option}
              onChange={() => {
                setOther(option === 'Other');
                onChange(option === 'Other' ? '' : option);
              }}
            />
            {picture?.(option)}
            {option}
          </label>
        ))}
      </div>
      {other ? (
        <input name={name} aria-label={`Your own ${legend.toLowerCase()}`} placeholder={`Your own ${legend.toLowerCase()}`} value={value} onChange={(e) => onChange(e.target.value)} maxLength={120} required autoFocus />
      ) : (
        <input type="hidden" name={name} value={value} />
      )}
    </fieldset>
  );
}

type Send = (before: { error: string }, form: FormData) => Promise<{ error: string }>;
type Props = { meeting?: Meeting; tutor: string; action: Send; submit: string; cta?: boolean };

/** The host and edit form: filling it in builds the page students will see. */
export function ClassBuilder({ meeting, tutor, action, submit, cta }: Props) {
  const [result, send] = useActionState(action, { error: '' });
  const [language, setLanguage] = useState(meeting?.language ?? '');
  const [level, setLevel] = useState(meeting?.level ?? '');
  const [topic, setTopic] = useState(meeting?.topic ?? '');
  const [about, setAbout] = useState(meeting?.about ?? '');
  const [startsAt, setStartsAt] = useState(meeting ? toInputVN(new Date(meeting.starts_at)) : '');
  const [lengthMin, setLengthMin] = useState(meeting?.length_min ?? 45);
  const [seats, setSeats] = useState(meeting?.seats ?? 5);
  const start = parseVN(startsAt);

  return (
    // React empties a form once its action has run; what was typed stays, so that one mistake can be put right
    <form action={send} onReset={(e) => e.preventDefault()}>
    <div className="grid w-full items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      {/* first on a phone, beside the form on a wide screen. It is laid out as the class page is. */}
      <aside className="lg:sticky lg:top-20 lg:order-last lg:max-h-[calc(100svh-6rem)] lg:overflow-y-auto">
        <p className="text-muted-foreground mt-0 text-sm font-semibold">What students will see on the class page</p>
        <div className="bg-card border-primary min-w-0 rounded-2xl border border-t-4 p-5 shadow-lg">
          {/* a new key when the animal changes, so it makes its little entrance again */}
          <SeaAnimal key={animalFor(language)} kind={animalFor(language)} className="motion-safe:animate-in zoom-in-50 spin-in-12 float-right ml-2 size-16 duration-500" />
          <div className="flex min-h-6 flex-wrap gap-2">
            <Badge variant="secondary">{language || 'Language'}</Badge>
            <Badge variant="outline">{level || 'Level'}</Badge>
            <Badge>scheduled</Badge>
          </div>
          <h2 className={`mt-3 mb-2 text-2xl font-extrabold wrap-break-word ${topic ? '' : 'text-muted-foreground'}`}>{topic || 'Your topic'}</h2>
          <p className={`whitespace-pre-line wrap-break-word ${about ? '' : 'text-muted-foreground text-sm'}`}>{about || 'What you write under “About this class” appears here.'}</p>
          <ClassFacts startsAt={Number.isNaN(start.getTime()) ? undefined : start.toISOString()} minutes={lengthMin} tutor={tutor} seats={`0 of ${seats} seats taken`} />
          {/* a picture of the button, not a button */}
          <span className="bg-cta text-cta-foreground mt-4 inline-block rounded-full px-6 py-2 text-sm font-bold">Book a seat</span>
        </div>
      </aside>

      <div className="bg-card grid min-w-0 gap-5 rounded-2xl border p-5 shadow-sm [&_input:not([type=radio],[type=range],[type=hidden])]:w-full [&_label]:font-semibold">
        <Choice name="language" legend="Language" known={languages} value={language} onChange={setLanguage} picture={(o) => <SeaAnimal kind={animalFor(o)} className="size-7" />} />
        <Choice name="level" legend="Level" known={levels} value={level} onChange={setLevel} />
        <label>
          Topic
          <input name="topic" value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={120} required placeholder="Ordering food abroad" />
        </label>
        <label className="max-w-none!">
          About this class (optional)
          <textarea className="max-w-none!" name="about" value={about} onChange={(e) => setAbout(e.target.value)} maxLength={1000} rows={4} placeholder="What will you practise? What should students prepare?" />
        </label>
        <label>
          Start (Vietnam time)
          <input type="datetime-local" name="startsAt" max="2099-12-31T23:59" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} required />
        </label>
        <label>
          Length: {lengthMin} minutes
          <input type="range" name="lengthMin" min={30} max={60} value={lengthMin} onChange={(e) => setLengthMin(Number(e.target.value))} className="accent-primary h-6 w-full cursor-pointer" />
        </label>
        <fieldset className="border-0 p-0">
          <legend className="mb-1.5 text-sm font-medium">Student seats: {seats}</legend>
          <div className="flex flex-wrap gap-1">
            {[1, 2, 3, 4, 5, 6, 7].map((n) => {
              const fish = <Fish aria-hidden="true" className={`size-8 transition ${n <= seats ? 'text-primary fill-highlight scale-110' : 'text-muted-foreground opacity-40'}`} />;
              // a class needs at least three seats, so the first two fish are always swimming
              if (n < 3) return <span key={n} className="p-1">{fish}</span>;
              return (
                <label key={n} className="has-focus-visible:ring-ring/50 relative cursor-pointer rounded-lg p-1 has-focus-visible:ring-3">
                  <input type="radio" name="seats" value={n} checked={seats === n} onChange={() => setSeats(n)} aria-label={`${n} seats`} className={unseen} />
                  {fish}
                </label>
              );
            })}
          </div>
        </fieldset>
        {/* beside the button, where the eyes are when it is pressed */}
        <ErrorBanner error={result.error} />
        <SubmitButton look={cta ? 'cta' : 'main'} className="justify-self-start">{submit}</SubmitButton>
      </div>
    </div>
    </form>
  );
}
