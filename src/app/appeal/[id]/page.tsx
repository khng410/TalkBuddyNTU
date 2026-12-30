import { getT } from '@/lib/lang-server';
import { PageError } from '@/components/page-error';
import { SubmitButton } from '@/components/submit';
import { notFound } from 'next/navigation';
import { appellant } from '../appellant';
import { appeal, myWarning } from '@/lib/integrity';
import { formatVN } from '@/lib/time';
import { act } from '@/lib/web';

async function send(warningId: string, form: FormData) {
  'use server';
  await act(`/appeal/${encodeURIComponent(warningId)}`, async () => appeal((await appellant()).id, warningId, String(form.get('text') ?? '')));
}

export default async function Appeal({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const t = await getT();
  const user = await appellant();
  const { id } = await params;
  const { error } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const warning = await myWarning(user.id, id);
  if (!warning) notFound();
  const open = !warning.removed_at && !warning.appeals && new Date().getTime() < Date.parse(warning.created_at) + 7 * 86_400_000;
  return (
    <>
      <h1>{t('Integrity warning', 'Cảnh cáo vi phạm')}</h1>
      <p>{formatVN(warning.created_at, t.lang)}: {warning.reason}</p>
      <PageError error={error} />
      {warning.removed_at && <p>{t('This warning was removed.', 'Cảnh cáo này đã được gỡ.')}</p>}
      {warning.appeals && (
        <>
          <p>{t('Your appeal:', 'Khiếu nại của bạn:')} {warning.appeals.text}</p>
          <p>
            {warning.appeals.upheld === null
              ? t('A different admin will decide it.', 'Một quản trị viên khác sẽ quyết định.')
              : `${warning.appeals.upheld ? t('Accepted', 'Chấp nhận') : t('Not accepted', 'Không chấp nhận')}: ${warning.appeals.decision_reason}`}
          </p>
        </>
      )}
      {open && (
        <form action={send.bind(null, id)}>
          <label>{t('Why this is wrong', 'Vì sao cảnh cáo này không đúng')} <textarea name="text" maxLength={2000} required /></label>
          <SubmitButton>{t('Send appeal', 'Gửi khiếu nại')}</SubmitButton>
        </form>
      )}
      {!open && !warning.appeals && !warning.removed_at && <p>{t('The 7 days for an appeal are over.', 'Đã hết 7 ngày để khiếu nại.')}</p>}
    </>
  );
}
