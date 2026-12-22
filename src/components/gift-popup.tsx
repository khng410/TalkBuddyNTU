'use client';
import { Gift, X } from 'lucide-react';
import Link from 'next/link';
import { Dialog } from 'radix-ui';
import { Button } from './ui/button';

const key = 'gift-popup-until';
/** Whether "Do not appear again for 24 hours" was ticked less than a day ago, on this device. */
export const popupHidden = () => Number(localStorage.getItem(key)) > Date.now();

const ink = '#10243d';
const cream = '#f7f1e1';
const red = '#d9442f';

/** A koi, facing right with its middle at 0,0: flat colours and one ink line, as in a woodblock print. */
const Koi = ({ at, fill, patch }: { at: string; fill: string; patch: string }) => (
  <g transform={at} stroke={ink} strokeWidth="1.3" strokeLinejoin="round">
    <path d="M-12 0q-6-9-12-8q3 8 0 16q6 1 12-8z" fill={fill} />
    <path d="M-13 0C-6-11 10-10 17 0C10 10-6 11-13 0z" fill={fill} />
    <path d="M-4-6q8-2 9 4q-6 5-9-4z" fill={patch} stroke="none" />
    <path d="M7-6q-4 6 0 12" fill="none" />
    <circle cx="11" cy="-2" r="1.5" fill={ink} stroke="none" />
  </g>
);

const Jelly = ({ at }: { at: string }) => (
  <g transform={at} strokeLinecap="round">
    <path d="M-8 4q-4 8 0 14t-1 10M0 5q4 8 0 14t1 12M8 4q4 7 0 13t2 9" fill="none" stroke="#f4b8ae" strokeWidth="2" />
    <path d="M-13 4C-13-16 13-16 13 4q-4-4-8.5 0q-4.500-4-9 0q-4.500-4-8.500 0z" fill="#f4b8ae" stroke={ink} strokeWidth="1.3" />
    <path d="M-7-4q3-6 9-6" fill="none" stroke={cream} strokeWidth="2" />
  </g>
);

/** Swimming left; the shell is marked with the hexagons of a kikko pattern. */
const Turtle = ({ at }: { at: string }) => (
  <g transform={at} stroke={ink} strokeWidth="1.3" strokeLinejoin="round">
    <path d="M-10-9q-13-13-25-9q8 10 19 15zM-9 9q-11 14-22 13q6-11 15-17zM14-8q10-8 17-4q-5 8-12 10zM14 8q10 8 16 5q-5-8-12-10zM21 0l9 0z" fill="#8fbf8a" />
    <path d="M-20-3q-12-6-17 2q4 9 17 4z" fill="#8fbf8a" />
    <circle cx="-31" cy="-1" r="1.4" fill={ink} stroke="none" />
    <ellipse rx="22" ry="15" fill="#3f7d58" />
    <path d="M-7-6h14l6 6l-6 6h-14l-6-6zM-7-6l-5-7M7-6l5-7M13 0h9M7 6l5 7M-7 6l-5 7M-13 0h-9" fill="none" stroke="#c9dfa9" />
  </g>
);

/** A woodblock sea: seigaiha scales under a curling crest, with a red sun by day and a pale moon by night. */
function Sea() {
  return (
    <svg viewBox="0 0 360 136" preserveAspectRatio="xMidYMax slice" aria-hidden="true" className="absolute inset-0 size-full">
      <defs>
        {/* each scale is rings inside rings; the second row overlaps the first by half */}
        <pattern id="seigaiha" width="28" height="14" patternUnits="userSpaceOnUse">
          <rect width="28" height="14" fill="#1d4e79" />
          {[[0, 7], [28, 7], [14, 14], [0, 21], [28, 21]].map(([x, y]) =>
            [14, 10, 6, 2].map((r, i) => <circle key={`${x}-${y}-${r}`} cx={x} cy={y} r={r} fill={i % 2 ? '#7fb3c8' : '#1d4e79'} />),
          )}
        </pattern>
      </defs>
      <circle cx="232" cy="44" r="26" className="fill-[#d9442f] dark:fill-[#f3ead2]" />
      <path d="M0 74q45-18 90 0t90 0t90 0t90 0v62H0z" fill="url(#seigaiha)" />
      <path d="M0 74q45-18 90 0t90 0t90 0t90 0" fill="none" stroke="#f7f1e1" strokeWidth="3" />
      {/* the great wave on the left, curling back on itself, with its claws of foam */}
      <path d="M0 40C22 16 70 8 96 30c14 12 12 30-2 32c-11 1-16-12-7-17c-14-6-27 4-24 19c3 17 24 24 47 20C74 98 34 82 0 100z" fill="#173d63" />
      <path d="M0 40C22 16 70 8 96 30c14 12 12 30-2 32M0 56c18-20 44-28 62-22M0 72c12-14 28-22 44-21" fill="none" stroke="#f7f1e1" strokeWidth="3" strokeLinecap="round" />
      {[[99, 31, 3.5], [108, 41, 2.5], [103, 56, 3], [88, 20, 2.5], [115, 27, 2], [76, 14, 2]].map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#f7f1e1" />
      ))}
      {/* one koi leaps past the sun; the rest of the company swims below */}
      <Koi at="translate(184 46) rotate(-32)" fill={red} patch={cream} />
      <path d="M162 68q4-8 9-9M172 72q7-5 12-3" fill="none" stroke={cream} strokeWidth="2" strokeLinecap="round" />
      <Koi at="translate(146 104)" fill={cream} patch={red} />
      <Koi at="translate(192 122) scale(0.8)" fill="#f2a63b" patch={cream} />
      <Turtle at="translate(268 104) rotate(8)" />
      <Jelly at="translate(330 82)" />
      <Jelly at="translate(34 108) scale(0.7)" />
    </svg>
  );
}

/** One stamp a day, as on a Japanese rally card; the thirtieth square holds the gift. The words above say the same. */
function Stamps({ done }: { done: number }) {
  return (
    <ol aria-hidden="true" className="m-0 grid list-none grid-cols-10 gap-1 p-0">
      {Array.from({ length: 30 }, (_, i) => {
        const stamped = i < done;
        return (
          <li key={i} className="grid aspect-square place-items-center">
            {stamped ? (
              // pressed by hand, so never quite straight; today's lands as the card opens
              <span
                style={{ rotate: `${((i * 7) % 5) * 6 - 12}deg` }}
                className={`grid size-full place-items-center rounded-full bg-[#c23a26] text-white ${i === done - 1 ? 'animate-in zoom-in-200 fade-in fill-mode-both delay-200 duration-300 ease-out motion-reduce:animate-none' : ''}`}
              >
                <svg viewBox="0 0 24 24" className="size-full" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <circle cx="12" cy="12" r="9.5" />
                  <path d="M5 16a7 7 0 0 1 14 0M8 16a4 4 0 0 1 8 0M11 16a1 1 0 0 1 2 0" />
                </svg>
              </span>
            ) : i === 29 ? (
              <span className="grid size-full place-items-center rounded-full border-2 border-[#c23a26] text-[#c23a26] dark:border-[#ff9b85] dark:text-[#ff9b85]">
                <Gift className="size-4" />
              </span>
            ) : (
              <span className="grid size-full place-items-center rounded-full border border-dashed border-current text-[11px] font-semibold tabular-nums opacity-70">{i + 1}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** How far the 30 days are, shown on opening the site. The tick is saved at once, so it holds however the page is left. */
export function GiftPopup({ days, onClose }: { days: number; onClose: () => void }) {
  const done = Math.min(days, 30);
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/55" />
        {/* washi paper by day, indigo by night */}
        <Dialog.Content className="animate-in fade-in motion-reduce:animate-none fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-50 max-h-[calc(100svh-1.5rem)] overflow-y-auto rounded-2xl bg-[#f7f1e1] text-[#14213d] shadow-2xl sm:inset-x-0 sm:top-1/2 sm:bottom-auto sm:mx-auto sm:w-96 sm:-translate-y-1/2 dark:bg-[#102a45] dark:text-[#f3ead2]">
          <div className="relative h-36 overflow-hidden">
            <Sea />
            <Dialog.Close data-slot="button" aria-label="Close" className="focus-visible:ring-ring absolute top-2 right-2 grid size-11 cursor-pointer place-items-center rounded-full bg-[#f7f1e1] text-[#14213d] shadow-md outline-none focus-visible:ring-3">
              <X aria-hidden="true" className="size-5" />
            </Dialog.Close>
          </div>
          <div className="grid gap-3 p-5 pt-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Dialog.Title className="m-0 text-2xl font-extrabold">30-day gift</Dialog.Title>
                <p className="m-0 font-semibold tabular-nums">Day {done} of 30{done < 30 && ` · ${30 - done} to go`}</p>
              </div>
              {/* "every day", on a paper slip */}
              <span lang="ja" aria-hidden="true" className="rounded-sm bg-[#c23a26] px-1.5 py-2 font-['Hiragino_Mincho_ProN','Yu_Mincho',serif] text-base leading-tight font-bold text-white [writing-mode:vertical-rl]">
                毎日
              </span>
            </div>
            <Stamps done={done} />
            <Dialog.Description className="m-0 text-sm opacity-80">
              {done === 30 ? '30 days done. Your gift is on its way.' : 'Open the site every day. Missing a day starts again.'}
            </Dialog.Description>
            <Dialog.Close asChild>
              <Button asChild className="h-11 rounded-full bg-[#c23a26] font-bold text-white hover:bg-[#a82f1e]">
                <Link href="/events">See events</Link>
              </Button>
            </Dialog.Close>
            <label className="flex min-h-11 cursor-pointer items-center gap-2">
              <input type="checkbox" onChange={(e) => (e.target.checked ? localStorage.setItem(key, String(Date.now() + 86_400_000)) : localStorage.removeItem(key))} />
              Do not appear again for 24 hours
            </label>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
