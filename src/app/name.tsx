'use client';
import { useT } from '@/components/lang';
import { ShopArt } from '@/components/shop-art';
import { frameStyle, parseLook } from '@/lib/look';
import type { Look } from '@/lib/shop';

/** A worn item next to a name: plain emoji are just text, a design is drawn at the size of the text. */
const worn = (look: string) => (parseLook(look) ? <ShopArt look={look} className="inline-grid size-[1.4em] align-text-bottom" /> : look);

/** A person's name with whatever they wear from the shop. */
export function Name({ name, look }: { name: string; look?: Look }) {
  const t = useT();
  return (
    <span style={look?.frame ? { ...frameStyle(look.frame, 2), borderRadius: 6, padding: '0 0.3rem' } : undefined}>
      {look?.hat && <>{worn(look.hat)} </>}
      {look?.photo ? (
        // eslint-disable-next-line @next/next/no-img-element -- a 160 px picture of our own, nothing for next/image to resize
        <img src={look.photo} alt="" className="mr-1 inline-block size-[1.4em] rounded-full object-cover align-text-bottom" />
      ) : (
        look?.avatar && <>{worn(look.avatar)} </>
      )}
      {name}
      {look?.badge && <> {worn(look.badge)}</>}
      {look?.alumni && <span className="ml-1.5 rounded-full border px-2 align-middle text-xs font-bold">{t('Alumni', 'Cựu SV')}</span>}
    </span>
  );
}
