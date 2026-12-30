import { getT } from '@/lib/lang-server';
import { PageError } from '@/components/page-error';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prepFor } from '@/lib/cards';
import { AppError } from '@/lib/errors';
import { joinToken } from '@/lib/room-access';
import { getMeeting } from '@/lib/meetings';
import { studentNote, tutorNotes } from '@/lib/memo';
import { tierFor } from '@/lib/island';
import { earnedPoints } from '@/lib/points';
import { roomState } from '@/lib/room';
import { signedIn } from '@/lib/web';
import { Hand } from './hand';
import { Notices } from './notices';
import { TutorRoom } from './panel';
import { Room } from './room';
import { StudentSide } from './side';
import { TimeLeft } from './time-left';
import { RoomTitle } from './title';

export default async function RoomPage({ params }: { params: Promise<{ id: string }> }) {
  const t = await getT();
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
        <PageError error={e.message} />
        <Link href={`/meetings/${id}`}>{t('Back to the class', 'Về trang lớp học')}</Link>
      </>
    );
  }

  const hosting = meeting.tutor_id === user.id;
  const state = await roomState(user.id, id);
  const tier = tierFor(await earnedPoints(user.id));
  const stage = (
    <Room
      serverUrl={process.env.LIVEKIT_URL!}
      token={token}
      meetingId={id}
      preview={!hosting}
      camBlocked={!state.host && state.camBlocked}
      tutorId={meeting.tutor_id}
      startsAt={meeting.starts_at}
      live={meeting.status === 'live'}
    />
  );

  if (hosting) {
    return <TutorRoom questions={prepFor(meeting).map((c) => c.question)} ready={meeting.language === 'English'} title={meeting.topic} tier={tier} meetingId={id} first={state} locked={meeting.locked} screenShare={meeting.screen_share} micsOff={meeting.mics_off} camerasOff={meeting.cameras_off} stage={stage} startsAt={meeting.starts_at} minutes={meeting.length_min} notes={(await tutorNotes(id)) ?? { words: '', mistakes: '', practise: '' }} />;
  }
  return (
    <>
      <div className="room-bar">
        <RoomTitle title={meeting.topic} tier={tier} />
        <TimeLeft startsAt={meeting.starts_at} minutes={meeting.length_min} />
        <Notices />
        <Hand meetingId={id} first={state} />
      </div>
      <div className="room-grid">
        <div className="room-stage">{stage}</div>
        {/* hidden until the student has joined, like everything else marked in-class */}
        <div className="room-side in-class">
          <StudentSide meetingId={id} note={await studentNote(user.id, id)} />
        </div>
      </div>
    </>
  );
}
