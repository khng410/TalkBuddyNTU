import Link from 'next/link';
import { notFound } from 'next/navigation';
import { listChat } from '@/lib/memo';
import { getMeeting, listSignups } from '@/lib/meetings';
import { loadProfile } from '@/lib/auth';
import { AppError } from '@/lib/errors';
import { signedIn } from '@/lib/web';
import { ReportForm } from './form';

export default async function Report({ searchParams }: { searchParams: Promise<{ meeting?: string }> }) {
  const user = await signedIn();
  const { meeting: id = '' } = await searchParams;
  const meeting = await getMeeting(id);
  if (!meeting) notFound();
  const booked = (await listSignups(id)).filter((s) => s.status !== 'held');
  if (meeting.tutor_id !== user.id && !booked.some((s) => s.user_id === user.id)) notFound();
  const tutor = await loadProfile(meeting.tutor_id);
  const people = [{ id: tutor.id, name: `${tutor.fullName} (tutor)` }, ...booked.map((s) => ({ id: s.user_id, name: s.profiles.full_name }))];
  const messages = await listChat(user.id, id).catch((e) => {
    if (e instanceof AppError) return [];
    throw e;
  });
  return (
    <>
      <h1>Report a problem</h1>
      <p><Link href={`/meetings/${id}`}>{meeting.topic}</Link>. Only admins see reports and evidence.</p>
      <ReportForm meetingId={id} people={people.filter((p) => p.id !== user.id)} messages={messages} />
    </>
  );
}
