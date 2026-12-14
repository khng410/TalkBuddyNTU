import Link from 'next/link';
import { listOpenMeetings, listPastMeetings } from '@/lib/meetings';
import { formatVN } from '@/lib/time';
import { signedIn } from '@/lib/web';

export default async function Meetings() {
  const user = await signedIn();
  const meetings = await listOpenMeetings();
  const past = await listPastMeetings(user.id);
  return (
    <>
      <h1>Meetings</h1>
      {user.tutorStatus === 'approved' && <p><Link href="/meetings/new">Host a new meeting</Link></p>}
      {meetings.length === 0 ? (
        <p>No meetings are planned yet.</p>
      ) : (
        <table>
          <thead><tr><th>When</th><th>Topic</th><th>Language</th><th>Level</th><th>Tutor</th></tr></thead>
          <tbody>
            {meetings.map((m) => (
              <tr key={m.id}>
                <td>{formatVN(m.starts_at)}</td>
                <td><Link href={`/meetings/${m.id}`}>{m.topic}</Link></td>
                <td>{m.language}</td>
                <td>{m.level}</td>
                <td>{m.profiles.full_name}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {past.length > 0 && (
        <>
          <h2>Your past meetings</h2>
          <ul>
            {past.map((m) => (
              <li key={m.id}><Link href={`/meetings/${m.id}`}>{m.topic}</Link>, {formatVN(m.starts_at)}{m.status === 'cancelled' && ' (cancelled)'}</li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
