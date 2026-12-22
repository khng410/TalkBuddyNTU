'use client';
import { useActionState } from 'react';
import { ErrorBanner } from '@/components/error-banner';
import { SubmitButton } from '@/components/submit';
import type { SiteEvent } from '@/lib/events';

type Send = (before: { error: string }, form: FormData) => Promise<{ error: string }>;

export function EventForm({ old, action }: { old?: SiteEvent; action: Send }) {
  const [result, send] = useActionState(action, { error: '' });
  return (
    // React empties a form once its action has run; what was typed stays, so that one mistake can be put right
    <form action={send} onReset={(e) => e.preventDefault()} className="grid max-w-xl justify-items-stretch gap-3">
      <label>
        Title
        <input name="title" defaultValue={old?.title} maxLength={120} required />
      </label>
      <label>
        Text
        <textarea name="body" defaultValue={old?.body} maxLength={2000} rows={4} required />
      </label>
      <div className="flex flex-wrap gap-3">
        <label>
          First day
          <input type="date" name="startsOn" defaultValue={old?.starts_on} required />
        </label>
        <label>
          Last day
          <input type="date" name="endsOn" defaultValue={old?.ends_on} required />
        </label>
      </div>
      <ErrorBanner error={result.error} />
      <SubmitButton className="justify-self-start">{old ? 'Save changes' : 'Add event'}</SubmitButton>
    </form>
  );
}
