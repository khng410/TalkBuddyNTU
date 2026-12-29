'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { HostAction } from '@/lib/host-actions';
import type { Notes } from '@/lib/memo';
import type { RoomState } from '@/lib/room';
import { card, host } from './actions';
import { Chat } from './chat';
import { Notices } from './notices';
import { TutorNotes } from './notes';
import { PresenceProvider } from './presence';
import { TutorView } from './panel-view';
import { useRoomState } from './use-room-state';

type Props = { title: string; tier: number; meetingId: string; first: RoomState; locked: boolean; screenShare: boolean; micsOff: boolean; camerasOff: boolean; stage: React.ReactNode; startsAt: string; minutes: number; notes: Notes; ready: boolean; questions: string[] };

export function TutorRoom({ meetingId, first, notes, ...props }: Props) {
  const router = useRouter();
  const { state, error, busy, run } = useRoomState(meetingId, first);
  const [messages, setMessages] = useState(0);
  if (!state.host) return null;
  return (
    <PresenceProvider>
    <TutorView
      {...props}
      state={state}
      busy={busy}
      error={error}
      act={(action: HostAction) => run(() => host(meetingId, action), () => router.refresh())}
      deal={(d) => run(() => card(meetingId, d))}
      tools={<Notices />}
      chat={<Chat meetingId={meetingId} onCount={setMessages} />}
      notes={<TutorNotes meetingId={meetingId} first={notes} />}
      messages={messages}
    />
    </PresenceProvider>
  );
}
