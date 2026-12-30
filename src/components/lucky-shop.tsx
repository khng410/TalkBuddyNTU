import { getT } from '@/lib/lang-server';
import { count } from '@/lib/count';
import { Empty } from '@/components/empty';
import { LuckyIcon } from '@/components/icons';
import { fancy, glow, ItemArt } from '@/components/item-art';
import { RarityTag } from '@/components/shop-tile';
import { SubmitButton } from '@/components/submit';
import type { Item } from '@/lib/shop';
import { cn } from '@/lib/utils';

type Buy = (itemId: string) => void | Promise<void>;

/** Items sold for lucky points, cheapest first, each with how close the person is. Same faces and glow as the main shop. */
export async function LuckyShop({ items, lucky, closed, buy }: { items: Item[]; lucky: number; closed: boolean; buy: Buy }) {
  const t = await getT();
  if (items.length === 0) return <Empty title={t('Nothing in the lucky shop yet.', 'Cửa hàng may mắn chưa có gì.')}>{t('Your lucky points are kept until items arrive.', 'Điểm may mắn của bạn được giữ lại cho đến khi có vật phẩm.')}</Empty>;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((item) => {
        const price = item.lucky_price!;
        const short = Math.max(0, price - lucky);
        return (
          <div key={item.id} className={cn('bg-card text-card-foreground flex min-w-0 flex-col items-center gap-2 rounded-2xl border-2 px-3 py-3 text-center shadow-md transition hover:-translate-y-0.5', glow[item.rarity])}>
            <ItemArt item={item} />
            <div className="w-full min-w-0">
              <h3 className="m-0 text-base leading-snug wrap-anywhere">{item.name}</h3>
              <p className="m-0 mt-1"><RarityTag rarity={item.rarity} className={fancy(item.rarity) ? 'tag-sheen' : undefined} /></p>
            </div>
            <div className="mt-auto grid w-full justify-items-center gap-1.5">
              <div role="progressbar" aria-label={t(`Lucky points toward ${item.name}`, `Điểm may mắn để đổi ${item.name}`)} aria-valuemin={0} aria-valuemax={price} aria-valuenow={Math.min(lucky, price)} className="bg-secondary h-1.5 w-full overflow-hidden rounded-full">
                <div className="h-full rounded-full bg-amber-400" style={{ width: `${Math.min(100, (lucky / price) * 100)}%` }} />
              </div>
              <form action={buy.bind(null, item.id)} className="m-0">
                <SubmitButton look="cta" confirm={t(`Buy ${item.name} for ${count(price, 'lucky point')}?`, `Đổi ${item.name} lấy ${price} điểm may mắn?`)} disabled={short > 0 || closed} className={cn('h-11 gap-1 px-3', (short > 0 || closed) && 'disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100')}>
                  <LuckyIcon className="size-5" />
                  {price}
                  <span className="sr-only"> {t('lucky points', 'điểm may mắn')}</span>
                </SubmitButton>
              </form>
              <p className="text-muted-foreground m-0 text-xs font-medium">{short > 0 ? t(`Need ${short} more`, `Thiếu ${short} điểm`) : t('You can buy this', 'Bạn đổi được rồi')}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
