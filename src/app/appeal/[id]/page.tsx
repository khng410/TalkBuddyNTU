import { notFound, redirect } from 'next/navigation';
import { appeal, myWarning } from '@/lib/integrity';
import { loadProfile } from '@/lib/auth';
import { currentUserId } from '@/lib/session';
import { formatVN } from '@/lib/time';
import { act } from '@/lib/web';

/** Not behind signedIn(): a blocked person must still be able to appeal. */
async function appellant() {
  const id = await currentUserId();
  if (!id) redirect('/login');
  return loadProfile(id);
}

async function send(warningId: string, form: FormData) {
  'use server';
  await act(`/appeal/${encodeURIComponent(warningId)}`, async () => appeal((await appellant()).id, warningId, String(form.get('text') ?? '')));
}

export default async function Appeal({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const user = await appellant();
  const { id } = await params;
  const { error } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const warning = await myWarning(user.id, id);
  if (!warning) notFound();
  const open = !warning.removed_at && !warning.appeals && new Date().getTime() < Date.parse(warning.created_at) + 7 * 86_400_000;
  return (
    <>
      <h1>Integrity warning</h1>
      <p>{formatVN(warning.created_at)}: {warning.reason}</p>
      {error && <p className="error" role="alert">{error}</p>}
      {warning.removed_at && <p>This warning was removed.</p>}
      {warning.appeals && (
        <>
          <p>Your appeal: {warning.appeals.text}</p>
          <p>
            {warning.appeals.upheld === null
              ? 'A different admin will decide it.'
              : `${warning.appeals.upheld ? 'Accepted' : 'Not accepted'}: ${warning.appeals.decision_reason}`}
          </p>
        </>
      )}
      {open && (
        <form action={send.bind(null, id)}>
          <label>Why this is wrong <textarea name="text" maxLength={2000} required /></label>
          <button>Send appeal</button>
        </form>
      )}
      {!open && !warning.appeals && !warning.removed_at && <p>The 7 days for an appeal are over.</p>}
    </>
  );
}
