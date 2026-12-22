'use client';
import { useActionState } from 'react';
import { ErrorBanner } from '@/components/error-banner';
import { PhotoInput } from '@/components/photo-input';
import { SubmitButton } from '@/components/submit';
import type { Application } from '@/lib/tutor';
import { LANGUAGES, LEVELS, RULES, YEARS } from '@/lib/tutor-options';

type Send = (before: { error: string }, form: FormData) => Promise<{ error: string }>;

export function ApplyForm({ old, action }: { old: Application | null; action: Send }) {
  const [result, send] = useActionState(action, { error: '' });
  const other = old?.languages.find((l) => !LANGUAGES.includes(l.language));
  const levelOf = (language: string) => (language === 'Other' ? other : old?.languages.find((l) => l.language === language))?.level ?? '';

  return (
    // React empties a form once its action has run; what was typed stays, so that one mistake can be put right
    <form action={send} onReset={(e) => e.preventDefault()} className="bg-card grid max-w-2xl gap-5 rounded-2xl border p-5 shadow-sm [&_label]:font-semibold max-sm:[&_input[name=certificate]]:w-full max-sm:[&_input[name=major]]:w-full">
      <label>
        Major or faculty
        <input name="major" defaultValue={old?.major} maxLength={120} required />
      </label>
      <label>
        Year of study
        <select name="year" defaultValue={old?.year ?? ''} required>
          <option value="" disabled>Choose one</option>
          {YEARS.map((y) => <option key={y} value={y}>{y === 'lecturer' ? 'I am a lecturer' : `Year ${y}`}</option>)}
        </select>
      </label>
      <fieldset className="grid gap-2 border-0 p-0">
        <legend className="mb-1.5 font-semibold">Languages you can teach, and your level</legend>
        {[...LANGUAGES, 'Other'].map((language) => (
          <div key={language} className="row">
            <label className="row min-w-28">
              <input type="checkbox" name="language" value={language} defaultChecked={language === 'Other' ? !!other : !!levelOf(language)} />
              {language}
            </label>
            {language === 'Other' && <input name="otherLanguage" aria-label="Name of the other language" placeholder="Which language?" defaultValue={other?.language} maxLength={40} />}
            <select name={`level-${language}`} aria-label={`Your level in ${language === 'Other' ? 'the other language' : language}`} defaultValue={levelOf(language)}>
              <option value="">Level</option>
              {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
        ))}
      </fieldset>
      <label>
        Certificate and score (optional)
        <input name="certificate" defaultValue={old?.certificate} maxLength={200} placeholder="IELTS 7.0, HSK 5…" />
      </label>
      <div className="grid gap-1">
        <span className="font-semibold">Photo of the certificate (optional)</span>
        <PhotoInput required={false} max={1600} label="Photo of the certificate (optional)" />
        <span className="text-muted-foreground text-sm">Only admins see it. It is deleted after the decision.</span>
      </div>
      <label className="max-w-none!">
        Why do you want to tutor?
        <textarea className="max-w-none!" name="why" defaultValue={old?.why} maxLength={1000} rows={4} required />
      </label>
      <div>
        <p className="mt-0 mb-1 font-semibold">Tutor rules</p>
        <ul className="mt-0 list-disc pl-5">{RULES.map((rule) => <li key={rule}>{rule}</li>)}</ul>
        <label className="row">
          <input type="checkbox" name="agreed" required /> I agree to these rules
        </label>
      </div>
      <ErrorBanner error={result.error} />
      <SubmitButton look="cta" className="justify-self-start">Send application</SubmitButton>
    </form>
  );
}
