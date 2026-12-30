import { getT } from '@/lib/lang-server';
import { frameColour, frameStyle } from '@/lib/look';
import { Gull } from '@/components/gull';
import { ShopArt, splitHat } from '@/components/shop-art';
import { RarityTag } from '@/components/shop-tile';
import type { Rarity } from '@/lib/rarity';
import type { Look } from '@/lib/shop';
import { cn } from '@/lib/utils';

const rim: Partial<Record<Rarity, string>> = { epic: 'card-epic', legendary: 'card-legendary', mythic: 'card-mythic' };

/**
 * How others see someone: a calm sea banner, the avatar big in its frame (their photo, a shop avatar, or Gió), the hat
 * on its head, the badge on a light chip at its corner, then the name and what they are here. Wearing something epic
 * or better lights the whole card up, with the turning light and embers of the shop.
 */
export async function ProfileCard({ name, look, tutor, rarity = 'normal' }: { name: string; look?: Look; tutor?: boolean; rarity?: Rarity }) {
  const t = await getT();
  const frame = look?.frame;
  const hat = look?.hat ? splitHat(look.hat) : null;
  const rimmed = rim[rarity];
  return (
    <section className={cn('text-card-foreground overflow-hidden rounded-3xl shadow-md', rimmed ?? 'bg-card from-card to-secondary/50 border bg-linear-to-b')}>
      <div aria-hidden="true" className="sea-scene relative h-28 overflow-hidden bg-linear-to-b from-[var(--sea-top)] to-[var(--sea-deep)] sm:h-32">
        {[10, 34, 70, 91].map((left, i) => (
          <span key={left} className="absolute rounded-full border border-white/40" style={{ left: `${left}%`, bottom: 10 + (i % 3) * 16, width: 7 + (i % 3) * 5, height: 7 + (i % 3) * 5 }} />
        ))}
      </div>
      <div className="-mt-16 flex flex-col items-center px-4 pb-6 text-center sm:-mt-[4.5rem]">
        <div className="relative mt-6">
          {/* a hat made of two emoji leaves its second one as a glow behind the person */}
          {hat?.aura && (
            <span aria-hidden="true" className="combo-pulse pointer-events-none absolute top-1/2 left-1/2 -z-0 -translate-x-1/2 -translate-y-1/2 text-[7rem] leading-none opacity-25">
              {hat.aura}
            </span>
          )}
          {rimmed && (
            <>
              <span aria-hidden="true" className="art-rays" />
              <span aria-hidden="true" className="art-orbit"><span>✦</span></span>
              {rarity !== 'epic' && [18, 42, 64, 84].map((left, i) => <span key={left} aria-hidden="true" className="ember" style={{ left: `${left}%`, animationDelay: `${i * 0.9}s` }} />)}
            </>
          )}
          <div
            className="bg-secondary relative grid size-32 place-items-center overflow-hidden rounded-full border-4 shadow-lg sm:size-36"
            style={frame ? { ...frameStyle(frame, 4, 'var(--secondary)'), boxShadow: `0 0 0 4px color-mix(in srgb, ${frameColour(frame)} 30%, transparent), 0 8px 24px -8px ${frameColour(frame)}` } : { borderColor: 'var(--card)' }}
          >
            {look?.photo ? (
              // eslint-disable-next-line @next/next/no-img-element -- our own 160 px picture
              <img src={look.photo} alt="" className="size-full object-cover" />
            ) : look?.avatar ? (
              <ShopArt look={look.avatar} className="size-20 sm:size-24" emojiClass="text-[4.5rem] leading-none whitespace-nowrap sm:text-[5.5rem]" />
            ) : (
              <Gull pose="wait" className="size-20 sm:size-24" />
            )}
          </div>
          {/* the hat sits on the head, large and a little tilted */}
          {hat && (
            <span className="absolute -top-12 left-1/2 z-10 grid size-24 -translate-x-1/2 rotate-6 place-items-center drop-shadow-lg sm:-top-14">
              <ShopArt look={hat.hat} className="size-20" emojiClass="text-[4.5rem] leading-none whitespace-nowrap" />
            </span>
          )}
          {look?.badge && (
            <span className="absolute right-0 bottom-0 z-10 grid size-14 place-items-center rounded-full border-2 border-white bg-white shadow-lg">
              <ShopArt look={look.badge} className="size-9" emojiClass="text-3xl leading-none whitespace-nowrap" />
            </span>
          )}
        </div>
        <h2 className="mt-5 mb-1.5 text-2xl font-extrabold wrap-anywhere sm:text-3xl">{name}</h2>
        <p className="m-0 flex flex-wrap items-center justify-center gap-1.5">
          <span className="bg-background/70 text-foreground rounded-full border px-3 py-0.5 text-xs font-bold">{t('Student', 'Sinh viên')}</span>
          {tutor && <span className="bg-primary text-primary-foreground rounded-full px-3 py-0.5 text-xs font-bold">{t('Tutor', 'Trợ giảng')}</span>}
          {look?.alumni && <span className="bg-background/70 text-foreground rounded-full border px-3 py-0.5 text-xs font-bold">{t('Alumni', 'Cựu SV')}</span>}
          {rarity !== 'normal' && <RarityTag rarity={rarity} className={rimmed ? 'tag-sheen' : undefined} />}
        </p>
      </div>
    </section>
  );
}
