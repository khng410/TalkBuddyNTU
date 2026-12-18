import { Empty } from '@/components/empty';
import { ShopArt } from '@/components/shop-art';
import { RarityTag } from '@/components/shop-tile';
import { SubmitButton } from '@/components/submit';
import type { Item } from '@/lib/shop';

type Buy = (itemId: string) => void | Promise<void>;

/** Items sold for lucky points, cheapest first. */
export function LuckyShop({ items, lucky, closed, buy }: { items: Item[]; lucky: number; closed: boolean; buy: Buy }) {
  if (items.length === 0) return <Empty title="Nothing in the lucky shop yet." />;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((item) => {
        const short = Math.max(0, item.lucky_price! - lucky);
        return (
          <div key={item.id} className="bg-card text-card-foreground flex min-w-0 flex-col items-center gap-2 rounded-2xl border-2 px-3 py-3 text-center shadow-md">
            {item.type === 'frame' ? (
              <span className="grid size-16 place-items-center rounded-lg border-4" style={{ borderColor: item.look }}>🖼️</span>
            ) : (
              <ShopArt look={item.look} className="size-16" />
            )}
            <h3 className="m-0 text-base leading-snug wrap-anywhere">{item.name}</h3>
            <RarityTag rarity={item.rarity} />
            <form action={buy.bind(null, item.id)} className="m-0">
              <SubmitButton look="cta" disabled={short > 0 || closed}>
                {item.lucky_price} lucky points
              </SubmitButton>
            </form>
            {short > 0 && <p className="text-muted-foreground m-0 text-xs font-medium">Need {short} more</p>}
          </div>
        );
      })}
    </div>
  );
}
