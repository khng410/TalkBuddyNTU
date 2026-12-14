'use client';
import type { RoomState } from '@/lib/room';
import { hand } from './actions';
import { useRoomState } from './use-room-state';

export function Hand({ meetingId, first }: { meetingId: string; first: RoomState }) {
  const { state, error, busy, run } = useRoomState(meetingId, first);
  if (state.host) return null;
  return (
    <section aria-live="polite">
      {error && <p className="error" role="alert">{error}</p>}
      <button className="in-class" disabled={busy} onClick={() => run(() => hand(meetingId, !state.handRaised))}>
        {state.handRaised ? 'Lower hand' : 'Raise hand ✋'}
      </button>
      {!state.micAllowed && <p>The tutor turned your microphone off.</p>}
      {state.camBlocked && <p>The tutor turned your camera off.</p>}
    </section>
  );
}
