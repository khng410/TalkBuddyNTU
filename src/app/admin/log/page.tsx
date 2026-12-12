import { notFound } from 'next/navigation';
import { namesOf, searchLog } from '@/lib/audit';
import { db } from '@/lib/db';
import { formatVN, parseVN } from '@/lib/time';
import { signedIn } from '@/lib/web';

export default async function Log({ searchParams }: { searchParams: Promise<{ email?: string; meeting?: string; from?: string; to?: string }> }) {
  const me = await signedIn();
  if (me.adminLevel === 'none') notFound();
  const { email = '', meeting = '', from = '', to = '' } = await searchParams;
  const person = email ? (await db().from('profiles').select('id').eq('email', email.trim().toLowerCase()).maybeSingle()).data : null;
  const day = (value: string, end = false) => (value ? new Date(parseVN(`${value}T00:00`).getTime() + (end ? 86_400_000 : 0)) : undefined);
  const entries =
    email && !person
      ? []
      : await searchLog(me.id, {
          personId: person?.id,
          meetingId: /^[0-9a-f-]{36}$/i.test(meeting) ? meeting : undefined,
          from: day(from),
          to: day(to, true),
        });
  const names = await namesOf(entries.flatMap((e) => [e.actor_id, e.subject_id]));
  const show = (v: unknown) => (v === null ? '' : JSON.stringify(v));

  return (
    <>
      <h1>Log</h1>
      <form className="row">
        <label>Email <input type="email" name="email" defaultValue={email} /></label>
        <label>Class ID <input name="meeting" defaultValue={meeting} /></label>
        <label>From <input type="date" name="from" defaultValue={from} /></label>
        <label>To <input type="date" name="to" defaultValue={to} /></label>
        <button>Search</button>
      </form>
      {entries.length === 0 && <p>No entries.</p>}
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
    </>
  );
}
