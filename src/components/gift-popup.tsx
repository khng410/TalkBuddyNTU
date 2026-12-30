'use client';
import { useT } from '@/components/lang';
import { Gift, X } from 'lucide-react';
import Link from 'next/link';
import { Dialog } from 'radix-ui';
import { SeaBanner } from './sea-banner';
import { Button } from './ui/button';

const key = 'gift-popup-until';
/** Whether "Do not appear again for 24 hours" was ticked less than a day ago, on this device. */
export const popupHidden = () => Number(localStorage.getItem(key)) > Date.now();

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
export function GiftPopup({ days, ticks, onClose }: { days: number; ticks: number; onClose: () => void }) {
  const t = useT();
  const done = Math.min(days, 30);
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/55" />
        {/* washi paper by day, indigo by night */}
        <Dialog.Content className="animate-in fade-in motion-reduce:animate-none fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-50 max-h-[calc(100svh-1.5rem)] overflow-y-auto rounded-2xl bg-[#f7f1e1] text-[#14213d] shadow-2xl sm:inset-x-0 sm:top-1/2 sm:bottom-auto sm:mx-auto sm:w-96 sm:-translate-y-1/2 dark:bg-[#102a45] dark:text-[#f3ead2]">
          <div className="relative h-36 overflow-hidden">
            <SeaBanner />
            <Dialog.Close data-slot="button" aria-label={t('Close', 'Đóng')} className="focus-visible:ring-ring absolute top-2 right-2 grid size-11 cursor-pointer place-items-center rounded-full bg-[#f7f1e1] text-[#14213d] shadow-md outline-none focus-visible:ring-3">
              <X aria-hidden="true" className="size-5" />
            </Dialog.Close>
          </div>
          <div className="grid gap-3 p-5 pt-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Dialog.Title className="m-0 text-2xl font-extrabold">{t('30-day gift', 'Quà 30 ngày')}</Dialog.Title>
                <p className="m-0 font-semibold tabular-nums">{t(`Day ${done} of 30`, `Ngày ${done}/30`)}{done < 30 && ` · ${t(`${30 - done} to go`, `còn ${30 - done} ngày`)}`}</p>
              </div>
              {/* "every day", on a paper slip */}
              <span lang="ja" aria-hidden="true" className="rounded-sm bg-[#c23a26] px-1.5 py-2 font-['Hiragino_Mincho_ProN','Yu_Mincho',serif] text-base leading-tight font-bold text-white [writing-mode:vertical-rl]">
                毎日
              </span>
            </div>
            <Stamps done={done} />
            <Dialog.Description className="m-0 text-sm opacity-80">
              {done === 30 ? t('30 days done. Your gift is on its way.', 'Đủ 30 ngày rồi. Quà của bạn đang trên đường đến.') : t('Open the site every day. Missing a day starts again.', 'Mở trang mỗi ngày. Bỏ lỡ một ngày là tính lại từ đầu.')}
            </Dialog.Description>
            <Dialog.Close asChild>
              <Link href="/events#challenge" className="flex min-h-11 items-center text-sm font-semibold tabular-nums underline underline-offset-2">{t(`Today’s challenge: ${ticks} of 7 ticks`, `Thử thách hôm nay: ${ticks}/7 dấu`)}</Link>
            </Dialog.Close>
            <Dialog.Close asChild>
              <Button asChild className="h-11 rounded-full bg-[#c23a26] font-bold text-white hover:bg-[#a82f1e]">
                <Link href="/events">{t('See events', 'Xem sự kiện')}</Link>
              </Button>
            </Dialog.Close>
            <label className="flex min-h-11 cursor-pointer items-center gap-2">
              <input type="checkbox" onChange={(e) => (e.target.checked ? localStorage.setItem(key, String(Date.now() + 86_400_000)) : localStorage.removeItem(key))} />
              {t('Do not appear again for 24 hours', 'Không hiện lại trong 24 giờ')}
            </label>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
