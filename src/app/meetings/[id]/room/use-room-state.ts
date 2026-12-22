'use client';
import { done } from '@/components/done';
import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { noticesFor } from '@/lib/notices';
import type { RoomState } from '@/lib/room';
import { state as fetchState } from './actions';
import { notify } from './notices';

/** The room's state, asked for every 3 seconds. */
// ponytail: polling; LiveKit data messages or Supabase Realtime if 3 seconds feels slow
export function useRoomState(meetingId: string, first: RoomState) {
  const [state, setState] = useState(first);
  const [error, setError] = useState('');
  const [busy, start] = useTransition();
  const seen = useRef(first);

  useEffect(() => {
    for (const text of noticesFor(seen.current, state)) notify(text);
    seen.current = state;
  }, [state]);

  useEffect(() => {
    const timer = setInterval(async () => {
      const result = await fetchState(meetingId);
      if (result.state) setState(result.state);
    }, 3000);
    return () => clearInterval(timer);
  }, [meetingId]);

  const run = useCallback(
    (change: () => Promise<{ state?: RoomState; error?: string }>, after?: () => void) =>
      start(async () => {
        const result = await change();
        setError(result.error ?? '');
        if (result.state) setState(result.state);
        if (!result.error) done();
        after?.();
      }),
    [],
  );
  return { state, error, busy, run };
}
