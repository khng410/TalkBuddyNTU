import { Gull } from '@/components/gull';
import { PearlIcon } from '@/components/icons';
import { ShopArt } from '@/components/shop-art';
import { SubmitButton } from '@/components/submit';
import { Badge } from '@/components/ui/badge';
import type { Rarity } from '@/lib/rarity';
import { pointsShort } from '@/lib/sea';
import type { Item } from '@/lib/shop';
import { cn } from '@/lib/utils';

export type Shown = Item;
type Act = (itemId: string) => void | Promise<void>;

const tag: Record<Rarity, string> = {
  normal: 'bg-slate-200 text-slate-700',
  rare: 'bg-sky-500 text-white',
  epic: 'bg-purple-600 text-white',
  legendary: 'bg-amber-400 text-amber-950',
  mythic: 'bg-linear-to-r from-rose-500 via-fuchsia-500 to-indigo-500 text-white',
};
// epic and above get a gradient rim and a tinted face (see .card-* in globals.css); rare keeps a plain blue edge
const glow: Record<Rarity, string> = { normal: '', rare: 'border-sky-400', epic: 'card-epic', legendary: 'card-legendary', mythic: 'card-mythic' };
const fancy = (rarity: Rarity) => rarity === 'epic' || rarity === 'legendary' || rarity === 'mythic';

export const RarityTag = ({ rarity, className }: { rarity: Rarity; className?: string }) => (
  <span className={cn('inline-block rounded-full px-2 py-0.5 text-[0.65rem] leading-4 font-extrabold tracking-wider uppercase', tag[rarity], className)}>{rarity}</span>
);

const kinds: Record<string, string> = { avatar: 'Avatar', frame: 'Frame', badge: 'Badge', hat: 'Hat', priority_booking: 'Perk' };

/** One thing for sale. Wearing it takes off whatever else of its kind is on. */
export function ShopTile({ item, have, points, buy, wear, takeOff }: { item: Shown; have?: { equipped: boolean }; points: number; buy: Act; wear: Act; takeOff: Act }) {
  const short = pointsShort(item.price, points);
  const perk = item.type === 'priority_booking';
  return (
    <div className={cn('bg-card text-card-foreground flex min-w-0 flex-col items-center gap-2 rounded-2xl border-2 px-3 py-3 text-center shadow-md transition hover:-translate-y-0.5', glow[item.rarity], have?.equipped && 'ring-cta ring-4')}>
      <div className="relative grid size-24 shrink-0 place-items-center">
        {fancy(item.rarity) && (
          <>
            {/* a slow turn of light behind the art, and a few twinkles; legendary and mythic add rising embers and a star that circles */}
            <span aria-hidden="true" className="art-rays" />
            {item.rarity !== 'epic' && (
              <>
                <span aria-hidden="true" className="art-orbit"><span>✦</span></span>
                {[14, 34, 58, 80].map((left, i) => (
                  <span key={left} aria-hidden="true" className="ember" style={{ left: `${left}%`, animationDelay: `${i * 0.9}s` }} />
                ))}
              </>
            )}
            {[['-top-1 left-1', '0s'], ['top-3 -right-2', '0.7s'], ['-bottom-1 right-3', '1.4s']].map(([where, delay]) => (
              <span key={where} aria-hidden="true" className={cn('art-twinkle absolute', where)} style={{ animationDelay: delay }}>✦</span>
            ))}
          </>
        )}
        <div className={cn('art-disc relative grid size-24 place-items-center rounded-full', fancy(item.rarity) ? 'art-disc-fancy art-float' : 'bg-secondary')}>
          {item.type === 'frame' ? (
            <span className="bg-card grid place-items-center rounded-lg border-4 p-0.5" style={{ borderColor: item.look }}>
              <Gull pose="wait" className="size-12" />
            </span>
          ) : (
            <ShopArt look={item.look} className="size-16" />
          )}
        </div>
      </div>
      <div className="w-full min-w-0">
        <h3 className="m-0 text-base leading-snug wrap-anywhere">{item.name}</h3>
        <p className="text-muted-foreground m-0 flex items-center justify-center gap-1.5 text-xs">
          <RarityTag rarity={item.rarity} className={fancy(item.rarity) ? 'tag-sheen' : undefined} />
          <span>{kinds[item.type] ?? item.type}</span>
        </p>
      </div>
      <div className="mt-auto grid w-full justify-items-center gap-1">
        {!have && (
          <form action={buy.bind(null, item.id)} className="m-0">
            <SubmitButton look="cta" disabled={short > 0} className={cn('gap-1 px-2', short > 0 && 'disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100')}>
              <PearlIcon className="size-5" />
              {item.price}
              <span className="sr-only"> points</span>
            </SubmitButton>
          </form>
        )}
        {!have && short > 0 && <p className="text-muted-foreground m-0 text-xs font-medium">Need {short} more</p>}
        {have && perk && <Badge variant="secondary">Yours</Badge>}
        {have && !perk &&
          (have.equipped ? (
            <form action={takeOff.bind(null, item.id)} className="m-0">
              <SubmitButton look="quiet">Take off</SubmitButton>
            </form>
          ) : (
            <form action={wear.bind(null, item.id)} className="m-0">
              <SubmitButton look="main">Wear</SubmitButton>
            </form>
          ))}
      </div>
    </div>
  );
}
