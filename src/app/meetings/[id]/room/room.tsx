'use client';
import { LiveKitRoom, VideoConference } from '@livekit/components-react';
import '@livekit/components-styles';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

type Props = { serverUrl: string; token: string; meetingId: string; mic: boolean; camera: boolean };

export function Room({ serverUrl, token, meetingId, mic, camera }: Props) {
  const router = useRouter();
  // keep the first token: the page re-renders after tutor actions and must not reconnect
  const [first] = useState(token);
  const [start] = useState({ mic, camera });
  const [problem, setProblem] = useState('');
  return (
    <>
      {problem && <p className="error" role="alert">{problem}</p>}
      <LiveKitRoom
        serverUrl={serverUrl}
        token={first}
        connect
        audio={start.mic}
        video={start.camera}
        onDisconnected={() => router.push(`/meetings/${meetingId}`)}
        onError={(e) => setProblem(e.message)}
        data-lk-theme="default"
        style={{ height: '70vh' }}
      >
        <VideoConference />
      </LiveKitRoom>
    </>
  );
}
