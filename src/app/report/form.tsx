'use client';
import { LoaderCircle } from 'lucide-react';
import { done } from '@/components/done';
import { SuccessBanner } from '@/components/error-banner';
import { Button } from '@/components/ui/button';
import { useState, useTransition } from 'react';
import { NO_ANSWER } from '@/lib/poll';
import { send, slots } from './actions';

type Props = { meetingId: string; people: { id: string; name: string }[]; messages: { id: number; name: string; text: string }[] };

export function ReportForm({ meetingId, people, messages }: Props) {
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, start] = useTransition();

  async function report(form: FormData) {
    const files = form.getAll('files').filter((f): f is File => f instanceof File && f.size > 0);
    let paths: string[] = [];
    if (files.length) {
      if (files.length > 3 || files.some((f) => f.size > 5 * 1024 * 1024)) return setError('Attach up to 3 files of up to 5 MB each');
      const places = await slots(files.length);
      if (!places.value) return setError(places.error!);
      for (const [i, file] of files.entries()) {
        const put = await fetch(places.value[i].url, { method: 'PUT', headers: { 'content-type': file.type }, body: file });
        if (!put.ok) return setError(`Could not upload ${file.name}. Use an image or a PDF.`);
      }
      paths = places.value.map((p) => p.path);
    }
    const result = await send(meetingId, String(form.get('who')), String(form.get('reason') ?? ''), {
      paths,
      chatIds: form.getAll('chat').map(Number),
    });
    if (result.error) setError(result.error);
    else {
      setSent(true);
      done();
    }
  }
  const submit = (form: FormData) =>
    start(async () => {
      setError('');
      await report(form).catch(() => setError(NO_ANSWER));
    });

  if (sent) return <SuccessBanner>Your report was sent. An admin will look at it.</SuccessBanner>;
  return (
    <form action={submit} onReset={(e) => e.preventDefault()}>
      <label>Who <select name="who" required defaultValue=""><option value="" disabled>Choose a person</option>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label>What happened <textarea name="reason" maxLength={500} required /></label>
      <label>Evidence: up to 3 images or PDFs, 5 MB each <input type="file" name="files" accept="image/png,image/jpeg,image/webp,application/pdf" multiple /></label>
      {messages.length > 0 && (
        <fieldset>
          <legend>Or chat messages from the class</legend>
          {messages.map((m) => (
            <label key={m.id} className="row"><input type="checkbox" name="chat" value={m.id} /> {m.name}: {m.text}</label>
          ))}
        </fieldset>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <Button type="submit" disabled={busy} className="h-10 px-4">
        {busy && <LoaderCircle className="animate-spin" aria-hidden="true" />}
        Send report
      </Button>
    </form>
  );
}
