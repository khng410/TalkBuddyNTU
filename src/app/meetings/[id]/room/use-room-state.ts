'use client';
import { useT } from '@/components/lang';
import { done } from '@/components/done';
import { useCallback, useEffect, useRef, useState } from 'react';
import { noticesFor } from '@/lib/notices';
import { noAnswer, poll } from '@/lib/poll';
import type { RoomState } from '@/lib/room';
import { state as fetchState } from './actions';
import { notify } from './notices';

/** The room's state, asked for every 3 seconds. */
// ponytail: polling; LiveKit data messages or Supabase Realtime if 3 seconds feels slow
export function useRoomState(meetingId: string, first: RoomState) {
  const t = useT();
  const [state, setState] = useState(first);
  const [error, setError] = useState('');
  // counted here, not with useTransition: that one stays pending until the polls behind the action are answered too
  const [running, setRunning] = useState(0);
  const seen = useRef(first);

  useEffect(() => {
    for (const text of noticesFor(seen.current, state, t)) notify(text);
    seen.current = state;
  }, [state, t]);

  useEffect(() => {
    return poll(async () => {
      const result = await fetchState(meetingId);
      if (result.state) setState(result.state);
    }, 3000);
  }, [meetingId]);

  const run = useCallback(
    async (change: () => Promise<{ state?: RoomState; error?: string }>, after?: () => void) => {
      setRunning((n) => n + 1);
      try {
        const result = await change();
        setError(result.error ?? '');
        if (result.state) setState(result.state);
        if (!result.error) done();
        after?.();
      } catch {
        // left alone, a lost connection would put the error page in place of the whole room, video and all
        setError(noAnswer(t));
      } finally {
        setRunning((n) => n - 1);
      }
    },
    [t],
  );
  return { state, error, busy: running > 0, run };
}
