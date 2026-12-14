'use client';
import { Button } from '@/components/ui/button';
import type { RoomState } from '@/lib/room';
import { hand } from './actions';
import { useRoomState } from './use-room-state';

export function Hand({ meetingId, first }: { meetingId: string; first: RoomState }) {
  const { state, error, busy, run } = useRoomState(meetingId, first);
  if (state.host) return null;
  return (
    <section aria-live="polite">
      {error && <p className="error" role="alert">{error}</p>}
      <Button className="in-class bg-cta text-cta-foreground hover:bg-cta/85 h-10 rounded-full px-5 font-bold" disabled={busy} onClick={() => run(() => hand(meetingId, !state.handRaised))}>
        {state.handRaised ? 'Lower hand' : 'Raise hand ✋'}
      </Button>
      {!state.micAllowed && <p>The tutor turned your microphone off.</p>}
      {state.camBlocked && <p>The tutor turned your camera off.</p>}
    </section>
  );
}
