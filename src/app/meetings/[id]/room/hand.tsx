'use client';
import { useT } from '@/components/lang';
import { Wave } from '@/components/ocean-scene';
import { Button } from '@/components/ui/button';
import type { RoomState } from '@/lib/room';
import { hand, turn } from './actions';
import { SpeakingCard } from './card';
import { notify } from './notices';
import { useRoomState } from './use-room-state';

export function Hand({ meetingId, first }: { meetingId: string; first: RoomState }) {
  const t = useT();
  const { state, error, busy, run } = useRoomState(meetingId, first);
  if (state.host) return null;
  const sign = (how: 'help' | 'pass') =>
    run(async () => {
      const result = await turn(meetingId, how);
      if (!result.error && how === 'pass') notify(t('You passed. Only your tutor knows.', 'Bạn đã nhường lượt. Chỉ trợ giảng biết.'), false);
      return result;
    });
  return (
    <>
    <section className="room-hand" aria-live="polite">
      {error && <p className="error" role="alert">{error}</p>}
      <Button className="in-class bg-cta text-cta-foreground hover:bg-cta/85 relative h-10 overflow-hidden rounded-full px-5 font-bold" disabled={busy} onClick={() => run(() => hand(meetingId, !state.handRaised))}>
        {state.handRaised ? t('Lower hand', 'Hạ tay') : t('Raise hand ✋', 'Giơ tay ✋')}
        {/* the water comes up in the button while the hand is up */}
        {state.handRaised && (
          <span aria-hidden="true">
            <Wave className="sea-wave bottom-0 h-2.5! [animation-duration:2.5s]" fill="var(--sea-water)" />
          </span>
        )}
      </Button>
      {!state.micAllowed && <p>{t('The tutor turned your microphone off.', 'Trợ giảng đã tắt micro của bạn.')}</p>}
      {state.camBlocked && <p>{t('The tutor turned your camera off.', 'Trợ giảng đã tắt camera của bạn.')}</p>}
    </section>
    {/* a full row of the bar, so it sits right above the video */}
    <SpeakingCard state={state} busy={busy} sign={sign} className="in-class basis-full" />
    </>
  );
}
