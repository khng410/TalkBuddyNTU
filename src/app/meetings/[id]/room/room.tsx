'use client';
import { Empty } from '@/components/empty';
import { Gull } from '@/components/gull';
import { LiveKitRoom, PreJoin, useRoomContext, VideoConference } from '@livekit/components-react';
import '@livekit/components-styles';
import { DisconnectReason, RoomEvent, type RemoteParticipant } from 'livekit-client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { notify } from './notices';

type Props = { serverUrl: string; token: string; meetingId: string; preview: boolean; camBlocked: boolean };

// Send each viewer only the picture size their tile needs, and stop sending sizes nobody watches.
// Without these, one full class can use most of a month's free video download.
const options = { adaptiveStream: true, dynacast: true };

/** Tells the tutor who comes and goes. */
function Arrivals() {
  const room = useRoomContext();
  useEffect(() => {
    const joined = (p: RemoteParticipant) => notify(`${p.name} joined.`);
    // the reason is passed along with the event, though the types leave it out
    const left = (p: RemoteParticipant, reason?: DisconnectReason) => {
      // the tutor removed them, so it is not news
      if (reason !== DisconnectReason.PARTICIPANT_REMOVED) notify(`${p.name} left.`);
    };
    room.on(RoomEvent.ParticipantConnected, joined).on(RoomEvent.ParticipantDisconnected, left);
    return () => void room.off(RoomEvent.ParticipantConnected, joined).off(RoomEvent.ParticipantDisconnected, left);
  }, [room]);
  return null;
}

export function Room({ serverUrl, token, meetingId, preview, camBlocked }: Props) {
  const router = useRouter();
  // keep the first token: the page re-renders after tutor actions and must not reconnect
  const [first] = useState(token);
  const [choice, setChoice] = useState(preview ? null : { mic: true, camera: true });
  const [problem, setProblem] = useState('');
  const [removed, setRemoved] = useState(false);
  if (removed) {
    return (
      <div role="alert" className="room-removed">
        <Empty title="You were removed from this class.">
          If that was a mistake, the tutor can let you back in; then reload this page.{' '}
          <Link href={`/meetings/${meetingId}`}>Back to the class page</Link>
        </Empty>
      </div>
    );
  }
  return (
    <>
      {problem && <p className="error" role="alert">{problem} Reload the page to try again.</p>}
      {choice ? (
        <LiveKitRoom
          serverUrl={serverUrl}
          token={first}
          options={options}
          connect
          audio={choice.mic}
          video={choice.camera}
          onDisconnected={(reason) => {
            if (reason !== DisconnectReason.PARTICIPANT_REMOVED) return router.push(`/meetings/${meetingId}`);
            setRemoved(true);
            notify('You were removed from this class.');
          }}
          onError={(e) => setProblem(e.message)}
          data-lk-theme="default"
          className="room-video"
        >
          <VideoConference />
          {!preview && <Arrivals />}
        </LiveKitRoom>
      ) : (
        <>
          <div className="room-hello">
            <Gull pose="wait" className="sea-float" />
            <p>Ready to dive in?</p>
          </div>
          <div data-lk-theme="default">
            {/* the component insists on a name; the class already has one, so its box is hidden */}
            <PreJoin
              defaults={{ username: 'me', audioEnabled: false, videoEnabled: !camBlocked }}
              persistUserChoices={false}
              onValidate={() => true}
              joinLabel="Join class"
              onSubmit={(v) => setChoice({ mic: v.audioEnabled, camera: v.videoEnabled && !camBlocked })}
              onError={(e) => setProblem(e.message)}
            />
          </div>
        </>
      )}
    </>
  );
}
