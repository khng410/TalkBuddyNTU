'use client';
import { LiveKitRoom, PreJoin, VideoConference } from '@livekit/components-react';
import '@livekit/components-styles';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

type Props = { serverUrl: string; token: string; meetingId: string; preview: boolean; camBlocked: boolean };

export function Room({ serverUrl, token, meetingId, preview, camBlocked }: Props) {
  const router = useRouter();
  // keep the first token: the page re-renders after tutor actions and must not reconnect
  const [first] = useState(token);
  const [choice, setChoice] = useState(preview ? null : { mic: true, camera: true });
  const [problem, setProblem] = useState('');
  return (
    <>
      {problem && <p className="error" role="alert">{problem} Reload the page to try again.</p>}
      {choice ? (
        <LiveKitRoom
          serverUrl={serverUrl}
          token={first}
          connect
          audio={choice.mic}
          video={choice.camera}
          onDisconnected={() => router.push(`/meetings/${meetingId}`)}
          onError={(e) => setProblem(e.message)}
          data-lk-theme="default"
          style={{ height: '70vh' }}
        >
          <VideoConference />
        </LiveKitRoom>
      ) : (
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
      )}
    </>
  );
}
