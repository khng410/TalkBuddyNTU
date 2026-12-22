import { Gull } from '@/components/gull';
import { ShopArt } from '@/components/shop-art';
import { frameStyle } from '@/lib/look';
import type { Rarity } from '@/lib/rarity';
import { cn } from '@/lib/utils';

export type Art = { look: string; type: string; rarity: Rarity };

// epic and above get a gradient rim and a tinted face (see .card-* in globals.css); rare keeps a plain blue edge
export const glow: Record<Rarity, string> = { normal: '', rare: 'border-sky-400', epic: 'card-epic', legendary: 'card-legendary', mythic: 'card-mythic' };
export const fancy = (rarity: Rarity) => rarity === 'epic' || rarity === 'legendary' || rarity === 'mythic';

/** A shop item's picture on its round face. The parent carries glow[rarity], which tints the face and sets the rays. */
export function ItemArt({ item }: { item: Art }) {
  return (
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
          <span className="bg-card grid place-items-center rounded-lg border-4 p-0.5" style={frameStyle(item.look, 4)}>
            <Gull pose="wait" className="size-12" />
          </span>
        ) : (
          <ShopArt look={item.look} className="size-16" />
        )}
      </div>
    </div>
  );
}
