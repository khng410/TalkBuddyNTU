import { Empty } from '@/components/empty';
import { ErrorBanner } from '@/components/error-banner';
import { SubmitButton } from '@/components/submit';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { listFlags, removeFlag } from '@/lib/flags';
import { formatVN } from '@/lib/time';
import { act, signedIn } from '@/lib/web';

const reasons = { tutor_late: 'tutor did not arrive', late_cancel: 'cancelled late', student_no_show: 'did not arrive', late_release: 'gave up a requested seat late' };

async function remove(id: string) {
  'use server';
  await act('/admin/flags', async () => removeFlag((await requireAdmin()).id, id));
}

export default async function Flags({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const me = await signedIn();
  if (me.adminLevel === 'none') notFound();
  const { error } = await searchParams;
  const flags = await listFlags(me.id);
  return (
    <>
      <h1>Flags</h1>
      <ErrorBanner error={error} />
      {flags.length === 0 && <Empty title="No flags." />}
      <ul>
        {flags.map((f) => (
          <li key={f.id} className="row justify-between">
            <span>
              {formatVN(f.created_at)}: {f.profiles.full_name} ({f.role}), {reasons[f.reason]},{' '}
              <Link href={`/meetings/${f.meeting_id}`}>{f.meetings.topic}</Link>
            </span>
            <form action={remove.bind(null, f.id)}><SubmitButton look="quiet">Remove flag</SubmitButton></form>
          </li>
        ))}
      </ul>
    </>
  );
}
