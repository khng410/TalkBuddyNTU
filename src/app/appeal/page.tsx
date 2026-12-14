import { Empty } from '@/components/empty';
import { SubmitButton } from '@/components/submit';
import Link from 'next/link';
import { myWarnings } from '@/lib/integrity';
import { formatVN } from '@/lib/time';
import { signOut } from '../login/actions';
import { appellant } from './appellant';

export default async function Warnings() {
  const user = await appellant();
  const warnings = await myWarnings(user.id);
  const blocked = user.blockedUntil && Date.parse(user.blockedUntil) > new Date().getTime() ? user.blockedUntil : null;
  return (
    <>
      <h1>Your warnings</h1>
      {blocked && (
        <>
          <p className="error" role="alert">Your account is blocked until {formatVN(blocked)}. You can still appeal within 7 days of a warning.</p>
          <form action={signOut}><SubmitButton look="quiet">Sign out</SubmitButton></form>
        </>
      )}
      {warnings.length === 0 && <Empty title="You have no warnings." />}
      <ul>
        {warnings.map((w) => (
          <li key={w.id}>
            <Link href={`/appeal/${w.id}`}>{formatVN(w.created_at)}</Link>: {w.reason}
            {w.removed_at && ' (removed)'}
          </li>
        ))}
      </ul>
    </>
  );
}
