import { Empty } from '@/components/empty';
import { SubmitButton } from '@/components/submit';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { namesOf, searchLog } from '@/lib/audit';
import { formatVN } from '@/lib/time';
import { signedIn } from '@/lib/web';
import { readFilter } from './filter';

export default async function Log({ searchParams }: { searchParams: Promise<{ email?: string; meeting?: string; case?: string; from?: string; to?: string }> }) {
  const me = await signedIn();
  if (me.adminLevel === 'none') notFound();
  const params = await searchParams;
  const { email = '', meeting = '', from = '', to = '' } = params;
  const filter = await readFilter(params);
  const entries = filter ? await searchLog(me.id, filter) : [];
  const names = await namesOf(entries.flatMap((e) => [e.actor_id, e.subject_id]));
  const show = (v: unknown) => (v === null ? '' : JSON.stringify(v));

  return (
    <>
      <h1>Log</h1>
      <form className="row items-end">
        <label>Email <input type="email" name="email" defaultValue={email} /></label>
        <label>Class ID <input name="meeting" defaultValue={meeting} /></label>
        <label>From <input type="date" name="from" defaultValue={from} /></label>
        <label>To <input type="date" name="to" defaultValue={to} /></label>
        {params.case && <input type="hidden" name="case" value={params.case} />}
        <SubmitButton>Search</SubmitButton>
      </form>
      {params.case && <p>Showing one case. <Link href="/admin/log">Show everything</Link></p>}
      {me.adminLevel === 'owner' && (
        <p><a href={`/admin/log/export?${new URLSearchParams(params as Record<string, string>)}`}>Download these entries as CSV</a></p>
      )}
      {entries.length === 0 && <Empty title="No entries." />}
      <div className="table-box">
      <table>
        <thead><tr><th>When</th><th>Who</th><th>Action</th><th>About</th><th>Change</th></tr></thead>
        <tbody>
          {entries.map((e) => (
            <tr key={e.id}>
              <td>{formatVN(e.at)}</td>
              <td>{e.actor_id ? (names[e.actor_id] ?? e.actor_id) : 'System'}</td>
              <td>{e.action}</td>
              <td>{e.subject_id && (names[e.subject_id] ?? e.subject_id)}</td>
              <td>{show(e.old)} {e.new !== null && `→ ${show(e.new)}`} {e.reason}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </>
  );
}
