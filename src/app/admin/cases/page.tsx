import { Empty } from '@/components/empty';
import { ErrorBanner } from '@/components/error-banner';
import { Section } from '@/components/section';
import { SubmitButton } from '@/components/submit';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin, requireOwner } from '@/lib/auth';
import { confirmCheating, decideAppeal, dismissReport, evidenceFor, liftBlock, listCases } from '@/lib/integrity';
import { formatVN } from '@/lib/time';
import { act, signedIn } from '@/lib/web';

const PAGE = '/admin/cases';
const reasonOf = (form: FormData) => String(form.get('reason') ?? '');

async function confirm(id: string, form: FormData) {
  'use server';
  await act(PAGE, async () => confirmCheating((await requireAdmin()).id, id, reasonOf(form)));
}
async function dismiss(id: string) {
  'use server';
  await act(PAGE, async () => dismissReport((await requireAdmin()).id, id));
}
async function decide(appealId: string, form: FormData) {
  'use server';
  await act(PAGE, async () => decideAppeal((await requireAdmin()).id, appealId, form.get('decision') === 'accept', reasonOf(form)));
}
async function unblockAccount(userId: string, form: FormData) {
  'use server';
  await act(PAGE, async () => liftBlock((await requireOwner()).id, userId, reasonOf(form)));
}

export default async function Cases({ searchParams }: { searchParams: Promise<{ error?: string; open?: string }> }) {
  const me = await signedIn();
  if (me.adminLevel === 'none') notFound();
  const { error, open } = await searchParams;
  const cases = await listCases(me.id);
  const evidence = open && cases.some((c) => c.id === open) ? await evidenceFor(me.id, open) : null;
  const now = new Date().getTime();

  return (
    <>
      <h1>Cases</h1>
      <ErrorBanner error={error} />
      {cases.length === 0 && <Empty title="No reports." />}
      {cases.map((c) => (
        <Section key={c.id}>
          <h2 className="mt-0">{c.accused.full_name}: {c.status}</h2>
          <p>
            {formatVN(c.created_at)}, reported by {c.reporter.full_name} in{' '}
            <Link href={`/meetings/${c.meeting_id}`}>{c.meetings.topic}</Link>: {c.reason}
          </p>
          {open === c.id && evidence ? (
            <ul>
              {evidence.files.map((url, i) => <li key={url}><a href={url} target="_blank" rel="noreferrer">File {i + 1}</a></li>)}
              {evidence.chat.map((m, i) => <li key={i}>{formatVN(m.at)} {m.name}: {m.text}</li>)}
              {evidence.files.length + evidence.chat.length === 0 && <li>The evidence has been deleted.</li>}
            </ul>
          ) : (
            <p><Link href={`${PAGE}?open=${c.id}`}>Show the evidence</Link></p>
          )}
          <p><Link href={`/admin/log?case=${c.id}`}>Log of this case</Link></p>
          {c.status === 'open' && (
            <div className="row">
              <form action={confirm.bind(null, c.id)} className="row">
                <label>Reason, sent to the person <input name="reason" maxLength={500} required /></label>
                <SubmitButton look="danger">Confirm cheating: take back the points and warn</SubmitButton>
              </form>
              <form action={dismiss.bind(null, c.id)}><SubmitButton look="quiet">Close without action</SubmitButton></form>
            </div>
          )}
          {c.warnings.map((w) => (
            <div key={w.id}>
              <p>Warning{w.removed_at && ' (removed)'}: {w.reason}</p>
              {w.appeals && <p>Appeal: {w.appeals.text}{w.appeals.upheld !== null && ` (${w.appeals.upheld ? 'accepted' : 'refused'}: ${w.appeals.decision_reason})`}</p>}
              {w.appeals && w.appeals.upheld === null && (
                <form action={decide.bind(null, w.appeals.id)} className="row">
                  <label>Reason <input name="reason" maxLength={500} required /></label>
                  <SubmitButton name="decision" value="accept">Accept the appeal</SubmitButton>
                  <SubmitButton look="quiet" name="decision" value="refuse">Refuse it</SubmitButton>
                </form>
              )}
            </div>
          ))}
          {me.adminLevel === 'owner' && c.accused.blocked_until && Date.parse(c.accused.blocked_until) > now && (
            <form action={unblockAccount.bind(null, c.accused_id)} className="row">
              <span>Blocked until {formatVN(c.accused.blocked_until)}.</span>
              <label>Reason <input name="reason" maxLength={500} required /></label>
              <SubmitButton>Lift the block</SubmitButton>
            </form>
          )}
        </Section>
      ))}
    </>
  );
}
