'use client';
import { useT } from '@/components/lang';
import { LoaderCircle } from 'lucide-react';
import { done } from '@/components/done';
import { SuccessBanner } from '@/components/error-banner';
import { Button } from '@/components/ui/button';
import { useState, useTransition } from 'react';
import { noAnswer } from '@/lib/poll';
import { send, slots } from './actions';

type Props = { meetingId: string; people: { id: string; name: string }[]; messages: { id: number; name: string; text: string }[] };

export function ReportForm({ meetingId, people, messages }: Props) {
  const t = useT();
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, start] = useTransition();

  async function report(form: FormData) {
    const files = form.getAll('files').filter((f): f is File => f instanceof File && f.size > 0);
    let paths: string[] = [];
    if (files.length) {
      if (files.length > 3 || files.some((f) => f.size > 5 * 1024 * 1024)) return setError(t('Attach up to 3 files of up to 5 MB each', 'Đính kèm tối đa 3 tệp, mỗi tệp không quá 5 MB'));
      const places = await slots(files.length);
      if (!places.value) return setError(places.error!);
      for (const [i, file] of files.entries()) {
        const put = await fetch(places.value[i].url, { method: 'PUT', headers: { 'content-type': file.type }, body: file });
        if (!put.ok) return setError(t(`Could not upload ${file.name}. Use an image or a PDF.`, `Không tải lên được ${file.name}. Hãy dùng ảnh hoặc PDF.`));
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
      await report(form).catch(() => setError(noAnswer(t)));
    });

  if (sent) return <SuccessBanner>{t('Your report was sent. An admin will look at it.', 'Báo cáo của bạn đã được gửi. Quản trị viên sẽ xem xét.')}</SuccessBanner>;
  return (
    <form action={submit} onReset={(e) => e.preventDefault()}>
      <label>{t('Who', 'Ai')} <select name="who" required defaultValue=""><option value="" disabled>{t('Choose a person', 'Chọn một người')}</option>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label>{t('What happened', 'Chuyện gì đã xảy ra')} <textarea name="reason" maxLength={500} required /></label>
      <label>{t('Evidence: up to 3 images or PDFs, 5 MB each', 'Bằng chứng: tối đa 3 ảnh hoặc PDF, mỗi tệp 5 MB')} <input type="file" name="files" className="w-full min-w-0" accept="image/png,image/jpeg,image/webp,application/pdf" multiple /></label>
      {messages.length > 0 && (
        <fieldset>
          <legend>{t('Or chat messages from the class', 'Hoặc tin nhắn trong lớp')}</legend>
          {messages.map((m) => (
            <label key={m.id} className="row"><input type="checkbox" name="chat" value={m.id} /> {m.name}: {m.text}</label>
          ))}
        </fieldset>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <Button type="submit" disabled={busy} className="h-10 px-4">
        {busy && <LoaderCircle className="animate-spin" aria-hidden="true" />}
        {t('Send report', 'Gửi báo cáo')}
      </Button>
    </form>
  );
}
