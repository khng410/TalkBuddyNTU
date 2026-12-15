'use client';
import { Section } from '@/components/section';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import type { HostAction } from '@/lib/livekit';
import type { RoomState } from '@/lib/room';
import { host } from './actions';
import { useRoomState } from './use-room-state';

type Props = { meetingId: string; first: RoomState; locked: boolean; screenShare: boolean; micsOff: boolean; camerasOff: boolean };

export function Panel({ meetingId, first, locked, screenShare, micsOff, camerasOff }: Props) {
  const router = useRouter();
  const { state, error, busy, run } = useRoomState(meetingId, first);
  const button = (label: string, action: HostAction) => (
    <Button
      variant={action.type === 'end' || action.type === 'remove' ? 'destructive' : 'outline'}
      className="h-9"
      disabled={busy}
      onClick={() => {
        if (action.type === 'end' && !confirm('End the meeting for everyone? This cannot be undone.')) return;
        run(() => host(meetingId, action), () => router.refresh());
      }}
    >
      {label}
    </Button>
  );

  return (
    <Section title="Tutor controls">
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row">
        {button(locked ? 'Unlock room' : 'Lock room', { type: 'lock', on: !locked })}
        {button(screenShare ? 'Stop student screen sharing' : 'Allow student screen sharing', { type: 'screenShare', on: !screenShare })}
        {button('End meeting', { type: 'end' })}
      </div>
      <div className="row">
        {button(micsOff ? 'Allow all mics' : 'All mics off', { type: 'micAll', on: micsOff })}
        {button(camerasOff ? 'Allow all cameras' : 'All cameras off', { type: 'cameraAll', on: camerasOff })}
      </div>
      <ul>
        {state.host &&
          state.students.map((s) => (
            <li key={s.id} className={s.handRaisedAt ? 'row hand-up' : 'row'}>
              <span>
                {s.name}
                {s.handRaisedAt && <> <span className="sea-hand">✋</span></>}
              </span>
              {s.handRaisedAt && button('Lower hand', { type: 'declineHand', userId: s.id })}
              {s.micAllowed ? button('Mic off', { type: 'micOff', userId: s.id }) : button('Allow mic', { type: 'allowMic', userId: s.id })}
              {s.camBlocked ? button('Allow camera', { type: 'allowCamera', userId: s.id }) : button('Camera off', { type: 'cameraOff', userId: s.id })}
              {button('Remove', { type: 'remove', userId: s.id })}
            </li>
          ))}
      </ul>
      {state.host && state.removed.length > 0 && (
        <>
          <h3>Removed</h3>
          <ul>
            {state.removed.map((s) => (
              <li key={s.id} className="row">
                <span>{s.name}</span>
                {button('Let back in', { type: 'restore', userId: s.id })}
              </li>
            ))}
          </ul>
        </>
      )}
    </Section>
  );
}
