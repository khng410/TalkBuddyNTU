import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { listReports, resolveReport } from '@/lib/safety';
import { formatVN } from '@/lib/time';
import { setActive } from '@/lib/users';
import { act, signedIn } from '@/lib/web';

async function resolve(id: string) {
  'use server';
  await act('/admin/reports', async () => resolveReport((await requireAdmin()).id, id));
}
async function deactivate(studentId: string) {
  'use server';
  await act('/admin/reports', async () => setActive((await requireAdmin()).id, studentId, false));
}

export default async function Reports({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const me = await signedIn();
  if (me.adminLevel === 'none') notFound();
  const { error } = await searchParams;
  const reports = await listReports(me.id);
  return (
    <>
      <h1>Reports</h1>
      {error && <p className="error" role="alert">{error}</p>}
      {reports.length === 0 && <p>No reports.</p>}
      <ul>
        {reports.map((r) => (
          <li key={r.id}>
            <p>
              {formatVN(r.created_at)}: {r.tutor.full_name} reported {r.student.full_name} in{' '}
              <Link href={`/meetings/${r.meeting_id}`}>{r.meetings.topic}</Link> ({r.status}): {r.reason}
            </p>
            {r.status === 'open' && (
              <div className="row">
                <form action={resolve.bind(null, r.id)}><button>Mark resolved</button></form>
                <form action={deactivate.bind(null, r.student_id)}><button>Deactivate student</button></form>
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
