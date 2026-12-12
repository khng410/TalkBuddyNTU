'use client';
import { LiveKitRoom, VideoConference } from '@livekit/components-react';
import '@livekit/components-styles';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function Room({ serverUrl, token, meetingId }: { serverUrl: string; token: string; meetingId: string }) {
  const router = useRouter();
  // keep the first token: the page re-renders after tutor actions and must not reconnect
  const [first] = useState(token);
  const [problem, setProblem] = useState('');
  return (
    <>
      {problem && <p className="error" role="alert">{problem}</p>}
      {/* camera off to start: this is speaking practice, and video is what uses up the free allowance */}
      <LiveKitRoom
        serverUrl={serverUrl}
        token={first}
        connect
        audio
        video={false}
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
