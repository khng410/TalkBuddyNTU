import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AppError } from '@/lib/errors';
import { joinToken } from '@/lib/livekit';
import { getMeeting, listSignups } from '@/lib/meetings';
import { signedIn } from '@/lib/web';
import { Panel } from './panel';
import { Room } from './room';

export default async function RoomPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await signedIn();
  const { id } = await params;
  const meeting = await getMeeting(id);
  if (!meeting) notFound();

  let token: string;
  try {
    token = await joinToken(user, id);
  } catch (e) {
    if (!(e instanceof AppError)) throw e;
    return (
      <>
        <p className="error" role="alert">{e.message}</p>
        <Link href={`/meetings/${id}`}>Back to the meeting</Link>
      </>
    );
  }

  return (
    <>
      <h1>{meeting.topic}</h1>
      <Room serverUrl={process.env.LIVEKIT_URL!} token={token} meetingId={id} />
      {meeting.tutor_id === user.id && (
        <Panel
          meetingId={id}
          locked={meeting.locked}
          screenShare={meeting.screen_share}
          students={(await listSignups(id))
            .filter((s) => s.status === 'joined')
            .map((s) => ({ id: s.user_id, name: s.profiles.full_name }))}
        />
      )}
    </>
  );
}
