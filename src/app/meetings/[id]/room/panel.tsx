'use client';
import { useRouter } from 'next/navigation';
import type { HostAction } from '@/lib/livekit';
import type { RoomState } from '@/lib/room';
import { host } from './actions';
import { useRoomState } from './use-room-state';

type Props = { meetingId: string; first: RoomState; locked: boolean; screenShare: boolean };

export function Panel({ meetingId, first, locked, screenShare }: Props) {
  const router = useRouter();
  const { state, error, busy, run } = useRoomState(meetingId, first);
  const button = (label: string, action: HostAction) => (
    <button disabled={busy} onClick={() => run(() => host(meetingId, action), () => router.refresh())}>{label}</button>
  );

  return (
    <section>
      <h2>Tutor controls</h2>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row">
        {button(locked ? 'Unlock room' : 'Lock room', { type: 'lock', on: !locked })}
        {button(screenShare ? 'Stop student screen sharing' : 'Allow student screen sharing', { type: 'screenShare', on: !screenShare })}
        {button('End meeting', { type: 'end' })}
      </div>
      <div className="row">
        {button('All mics off', { type: 'micAll', on: false })}
        {button('Allow all mics', { type: 'micAll', on: true })}
        {button('All cameras off', { type: 'cameraAll', on: false })}
        {button('Allow all cameras', { type: 'cameraAll', on: true })}
      </div>
      <ul>
        {state.host &&
          state.students.map((s) => (
            <li key={s.id} className="row">
              <span>{s.name}{s.handRaisedAt && ' ✋'}</span>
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
    </section>
  );
}
