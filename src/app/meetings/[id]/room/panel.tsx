'use client';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import type { HostAction } from '@/lib/livekit';
import { host } from './actions';

type Props = { meetingId: string; students: { id: string; name: string }[]; locked: boolean; screenShare: boolean };

export function Panel({ meetingId, students, locked, screenShare }: Props) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [error, setError] = useState('');

  const run = (action: HostAction) =>
    start(async () => {
      setError((await host(meetingId, action)).error ?? '');
      router.refresh();
    });
  const button = (label: string, action: HostAction) => (
    <button disabled={busy} onClick={() => run(action)}>{label}</button>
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
      <ul>
        {students.map((s) => (
          <li key={s.id} className="row">
            {s.name}
            {button('Mute', { type: 'mute', userId: s.id })}
            {button('Remove', { type: 'remove', userId: s.id })}
          </li>
        ))}
      </ul>
    </section>
  );
}
