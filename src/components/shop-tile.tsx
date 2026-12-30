'use client';
import { useT } from '@/components/lang';
import { count } from '@/lib/count';
import { PearlIcon } from '@/components/icons';
import { fancy, glow, ItemArt } from '@/components/item-art';
import { SubmitButton } from '@/components/submit';
import { Badge } from '@/components/ui/badge';
import { rarityName, type Rarity } from '@/lib/rarity';
import { pointsShort } from '@/lib/sea';
import type { Item } from '@/lib/shop';
import { cn } from '@/lib/utils';

export type Shown = Item;
type Act = (itemId: string) => void | Promise<void>;

const tag: Record<Rarity, string> = {
  normal: 'bg-slate-200 text-slate-700',
  rare: 'bg-sky-700 text-white',
  epic: 'bg-purple-600 text-white',
  legendary: 'bg-amber-400 text-amber-950',
  mythic: 'bg-linear-to-r from-rose-500 via-fuchsia-500 to-indigo-500 text-white',
};

export const RarityTag = ({ rarity, className }: { rarity: Rarity; className?: string }) => (
  <span className={cn('inline-block rounded-full px-2 py-0.5 text-xs leading-4 font-extrabold tracking-wider whitespace-nowrap uppercase', tag[rarity], className)}>{rarityName(rarity, useT())}</span>
);

const kinds: Record<string, [string, string]> = { avatar: ['Avatar', 'Ảnh đại diện'], frame: ['Frame', 'Khung tên'], badge: ['Badge', 'Huy hiệu'], hat: ['Hat', 'Mũ'], priority_booking: ['Perk', 'Đặc quyền'] };

/** One thing for sale. Wearing it takes off whatever else of its kind is on. */
export function ShopTile({ item, have, points, buy, wear, takeOff }: { item: Shown; have?: { equipped: boolean }; points: number; buy: Act; wear: Act; takeOff: Act }) {
  const t = useT();
  const short = pointsShort(item.price, points);
  const perk = item.type === 'priority_booking';
  return (
    <div className={cn('bg-card text-card-foreground flex min-w-0 flex-col items-center gap-2 rounded-2xl border-2 px-3 py-3 text-center shadow-md transition hover:-translate-y-0.5', glow[item.rarity], have?.equipped && 'ring-cta ring-4')}>
      <ItemArt item={item} />
      <div className="w-full min-w-0">
        <h3 className="m-0 text-base leading-snug wrap-anywhere">{item.name}</h3>
        <p className="text-muted-foreground m-0 flex flex-wrap items-center justify-center gap-1.5 text-xs">
          <RarityTag rarity={item.rarity} className={fancy(item.rarity) ? 'tag-sheen' : undefined} />
          <span>{kinds[item.type] ? t(...kinds[item.type]) : item.type}</span>
        </p>
      </div>
      <div className="mt-auto grid w-full justify-items-center gap-1">
        {!have && (
          <form action={buy.bind(null, item.id)} className="m-0">
            <SubmitButton look="cta" confirm={t(`Buy ${item.name} for ${count(item.price, 'point')}?`, `Mua ${item.name} với giá ${item.price} điểm?`)} disabled={short > 0} className={cn('gap-1 px-2 pointer-coarse:min-h-11', short > 0 && 'disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100')}>
              <PearlIcon className="size-5" />
              {item.price}
              <span className="sr-only"> {t('points', 'điểm')}</span>
            </SubmitButton>
          </form>
        )}
        {!have && short > 0 && <p className="text-muted-foreground m-0 text-xs font-medium">{t(`Need ${short} more`, `Thiếu ${short} điểm`)}</p>}
        {have && perk && <Badge variant="secondary">{t('Yours', 'Của bạn')}</Badge>}
        {have && !perk &&
          (have.equipped ? (
            <form action={takeOff.bind(null, item.id)} className="m-0">
              <SubmitButton look="quiet">{t('Take off', 'Tháo ra')}</SubmitButton>
            </form>
          ) : (
            <form action={wear.bind(null, item.id)} className="m-0">
              <SubmitButton look="main">{t('Wear', 'Dùng')}</SubmitButton>
            </form>
          ))}
      </div>
    </div>
  );
}
