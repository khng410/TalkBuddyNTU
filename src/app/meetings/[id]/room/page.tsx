import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AppError } from '@/lib/errors';
import { joinToken } from '@/lib/livekit';
import { getMeeting } from '@/lib/meetings';
import { roomState } from '@/lib/room';
import { signedIn } from '@/lib/web';
import { Chat } from './chat';
import { Hand } from './hand';
import { Notices } from './notices';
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

  const hosting = meeting.tutor_id === user.id;
  const state = await roomState(user.id, id);

  return (
    <>
      <h1>{meeting.topic}</h1>
      <Notices />
      {!hosting && <Hand meetingId={id} first={state} />}
      <Room
        serverUrl={process.env.LIVEKIT_URL!}
        token={token}
        meetingId={id}
        preview={!hosting}
        camBlocked={!state.host && state.camBlocked}
      />
      <Chat meetingId={id} />
      {hosting && <Panel meetingId={id} first={state} locked={meeting.locked} screenShare={meeting.screen_share} micsOff={meeting.mics_off} camerasOff={meeting.cameras_off} />}
    </>
  );
}
