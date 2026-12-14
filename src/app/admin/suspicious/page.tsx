import { Empty } from '@/components/empty';
import { notFound } from 'next/navigation';
import { suspicious } from '@/lib/suspicious';
import { formatVN } from '@/lib/time';
import { signedIn } from '@/lib/web';

export default async function Suspicious() {
  const me = await signedIn();
  if (me.adminLevel === 'none') notFound();
  const found = await suspicious(me.id);
  return (
    <>
      <h1>Suspicious activity</h1>
      <p>Tutors with 4 or more counted classes within 7 days that the same 3 or more students attended. Nothing happens to anyone automatically.</p>
      {found.length === 0 && <Empty title="Nothing to show for the last 90 days." />}
      <ul>
        {found.map((s) => (
          <li key={s.tutorId}>{s.tutor}: {s.classes} classes from {formatVN(s.from)}, always with {s.students.join(', ')}</li>
        ))}
      </ul>
    </>
  );
}
