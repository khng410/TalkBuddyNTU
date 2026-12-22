'use client';
import { X } from 'lucide-react';
import Link from 'next/link';
import { Dialog } from 'radix-ui';
import { useRef } from 'react';
import { Gull } from './gull';
import { StreakDots } from './streak-card';
import { Button } from './ui/button';

const key = 'gift-popup-until';
/** Whether "Do not appear again for 24 hours" was ticked less than a day ago, on this device. */
export const popupHidden = () => Number(localStorage.getItem(key)) > Date.now();

/** How far the 30 days are, shown on opening the site. However it is closed, the tick is honoured. */
export function GiftPopup({ days, onClose }: { days: number; onClose: () => void }) {
  const hide = useRef(false);
  const done = Math.min(days, 30);
  const close = () => {
    if (hide.current) localStorage.setItem(key, String(Date.now() + 86_400_000));
    onClose();
  };
  return (
    <Dialog.Root open onOpenChange={(open) => !open && close()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content className="bg-card text-card-foreground animate-in fade-in motion-reduce:animate-none fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-50 grid max-h-[calc(100svh-1.5rem)] gap-3 overflow-y-auto rounded-2xl border p-5 shadow-xl sm:inset-x-0 sm:top-1/2 sm:bottom-auto sm:mx-auto sm:w-96 sm:-translate-y-1/2">
          <div className="flex items-center gap-3">
            <Gull pose="wait" className="size-14 shrink-0" />
            <Dialog.Title className="m-0 flex-1 text-xl font-bold">30-day gift</Dialog.Title>
            <Dialog.Close data-slot="button" aria-label="Close" className="hover:bg-muted focus-visible:ring-ring/50 grid size-11 shrink-0 cursor-pointer place-items-center self-start rounded-full outline-none focus-visible:ring-3">
              <X aria-hidden="true" className="size-5" />
            </Dialog.Close>
          </div>
          <div>
            <p className="m-0 font-semibold tabular-nums">Day {done} of 30{done < 30 && ` · ${30 - done} to go`}</p>
            <StreakDots done={done} />
            <Dialog.Description className="text-muted-foreground m-0 text-sm">
              {done === 30 ? '30 days done. Your gift is on its way.' : 'Open the site every day. Missing a day starts again.'}
            </Dialog.Description>
          </div>
          <Dialog.Close asChild>
            <Button asChild className="bg-cta text-cta-foreground hover:bg-cta/85 h-11 rounded-full font-bold">
              <Link href="/events">See events</Link>
            </Button>
          </Dialog.Close>
          <label className="flex min-h-11 cursor-pointer items-center gap-2">
            <input type="checkbox" onChange={(e) => (hide.current = e.target.checked)} />
            Do not appear again for 24 hours
          </label>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
