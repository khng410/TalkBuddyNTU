'use client';
import { useActionState, useState } from 'react';
import { SeaAnimal } from '@/components/animals';
import { ErrorBanner } from '@/components/error-banner';
import { SubmitButton } from '@/components/submit';
import { joinWarning } from '@/lib/request-rules';
import { animalFor } from '@/lib/sea';
import { LANGUAGES, LEVELS } from '@/lib/tutor-options';
import { Choice } from '../../class-builder';

type Props = { action: (before: { error: string }, form: FormData) => Promise<{ error: string }>; tutors: { id: string; name: string }[]; min: string; max: string };

export function AskForm({ action, tutors, min, max }: Props) {
  const [result, send] = useActionState(action, { error: '' });
  const [language, setLanguage] = useState('');
  const [level, setLevel] = useState('');
  return (
    // React empties a form once its action has run; what was typed stays, so that one mistake can be put right
    <form action={send} onReset={(e) => e.preventDefault()} className="bg-card grid max-w-2xl min-w-0 gap-5 rounded-2xl border p-5 shadow-sm [&_input:not([type=radio],[type=hidden])]:w-full [&>label]:w-full [&_label]:font-semibold">
      <Choice name="language" legend="Language" known={LANGUAGES} value={language} onChange={setLanguage} picture={(o) => <SeaAnimal kind={animalFor(o)} className="size-7" />} />
      <Choice name="level" legend="Level" known={LEVELS} value={level} onChange={setLevel} />
      <label>
        Topic
        <input name="topic" maxLength={120} required placeholder="Ordering food abroad" />
      </label>
      <label>
        Start (Vietnam time)
        <input type="datetime-local" name="startsAt" min={min} max={max} required aria-describedby="when" />
        <span id="when" className="text-muted-foreground text-sm font-normal">From tomorrow to 30 days from now. The tutor cannot change it.</span>
      </label>
      {tutors.length > 0 && (
        <label>
          Tutor (optional)
          <select name="tutor" defaultValue="" className="w-full" aria-describedby="who">
            <option value="">Any tutor</option>
            {tutors.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <span id="who" className="text-muted-foreground text-sm font-normal">We email the tutor you choose. Another tutor can still take it.</span>
        </label>
      )}
      <p className="bg-secondary text-secondary-foreground m-0 rounded-xl px-4 py-3 text-sm">{joinWarning}</p>
      <ErrorBanner error={result.error} />
      <SubmitButton look="cta" className="h-11 justify-self-start rounded-full px-6">Ask for this class</SubmitButton>
    </form>
  );
}
