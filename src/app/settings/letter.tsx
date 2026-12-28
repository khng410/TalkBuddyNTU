'use client';
import { useState } from 'react';
import { letterAiAction } from '@/app/my-meetings/actions';
import { Choice } from '@/components/share-win';

/** Whether an AI may help write Gió's letters. */
export function LetterChoice({ on }: { on: boolean }) {
  const [now, setNow] = useState(on);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const change = async (next: boolean) => {
    setSaving(true);
    const r = await letterAiAction(next).catch(() => ({ error: 'We could not tell if that was saved. Reload this page to see.' }));
    setError(r.error ?? '');
    if (!r.error) setNow(next);
    setSaving(false);
  };
  return (
    <div>
      <Choice
        label="Let an AI help write them"
        hint="It reads your class topics, your numbers and your tutors’ notes, not your name. Off: Gió writes a simpler letter alone. A change counts from your next letter."
        checked={now}
        busy={saving}
        change={change}
      />
      {error && <p role="alert" className="error m-0">{error}</p>}
    </div>
  );
}
