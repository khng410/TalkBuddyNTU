'use client';
import { useT } from '@/components/lang';
import { X } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { checkInAction } from '@/app/check-in';
import { GiftPopup, popupHidden } from '@/components/gift-popup';
import { ShareWin } from '@/components/share-win';
import { ShopArt } from '@/components/shop-art';
import { frameStyle } from '@/lib/look';
import { dayVN } from '@/lib/time';

type Gift = { id: string; name: string; look: string; type: string };

/**
 * Tells the server the site is being looked at: on opening, on changing page and on coming back to the tab, at most once per
 * Vietnam day. It lives in the layout, which is not rendered again between pages. Once per opening it shows how far the 30 days
 * are; on the day a gift arrives, says that instead.
 */
export function CheckIn() {
  const t = useT();
  const path = usePathname();
  const router = useRouter();
  const sent = useRef('');
  const [gift, setGift] = useState<Gift | null>(null);
  const [popup, setPopup] = useState<{ days: number; ticks: number } | null>(null);
  const opened = useRef(false);

  useEffect(() => {
    const visit = () => {
      const today = dayVN(new Date());
      if (document.visibilityState !== 'visible' || sent.current === today) return;
      sent.current = today;
      checkInAction().then(
        (answer) => {
          if (answer?.gift) setGift(answer.gift);
          // only the first answer: not over a live class or the page that already shows it, nor on /about, whose links reload the site.
          // Days are 0 only for the rest of a gift day.
          if (answer && !opened.current) {
            opened.current = true;
            if (answer.days > 0 && !answer.gift && !/\/room$|^\/(events|about)$/.test(location.pathname) && !popupHidden()) setPopup({ days: answer.days, ticks: answer.ticks });
          }
          // so the count on the page is today's
          if (answer?.counted) router.refresh();
        },
        // a lost connection: the next page or look at the tab tries again
        () => { sent.current = ''; },
      );
    };
    visit();
    document.addEventListener('visibilitychange', visit);
    return () => document.removeEventListener('visibilitychange', visit);
  }, [path, router]);

  // the live region is there before the message, or screen readers may not read it
  return (
    <>
    {popup && <GiftPopup {...popup} onClose={() => setPopup(null)} />}
    <div role="status" className="fixed right-3 bottom-20 left-3 z-50 sm:left-auto sm:w-96 lg:bottom-4">
      {gift && (
        <div className="bg-card text-card-foreground border-primary animate-in fade-in slide-in-from-bottom-4 motion-reduce:animate-none flex items-center gap-3 rounded-2xl border-2 p-3 shadow-xl">
          <span aria-hidden="true" className="bg-secondary grid size-14 shrink-0 place-items-center rounded-full">
            {gift.type === 'frame' ? <span className="bg-card size-8 rounded-lg border-4" style={frameStyle(gift.look, 4)} /> : <ShopArt look={gift.look} className="size-10" emojiClass="text-3xl leading-none" />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="m-0 font-bold wrap-anywhere">{t(`You got ${gift.name}!`, `Bạn nhận được ${gift.name}!`)}</p>
            <p className="m-0 text-sm">{t('30 days in a row.', '30 ngày liên tiếp.')} <Link href="/profile" onClick={() => setGift(null)} className="inline-block py-1 font-semibold underline underline-offset-2">{t('Wear it on your profile', 'Đeo ở trang hồ sơ')}</Link></p>
            <ShareWin itemId={gift.id} name={gift.name} win="streak" className="mt-1" />
          </div>
          <button type="button" aria-label={t('Close', 'Đóng')} onClick={() => setGift(null)} className="hover:bg-muted grid size-11 shrink-0 cursor-pointer place-items-center self-start rounded-full">
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>
      )}
    </div>
    </>
  );
}
