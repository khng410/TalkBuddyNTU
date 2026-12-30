import { Noto_Serif_JP, Shippori_Mincho_B1 } from 'next/font/google';
import type { Lang } from '@/lib/lang';

const mincho = Shippori_Mincho_B1({ subsets: ['latin'], weight: ['500', '700', '800'], preload: false });
/** Shippori has no Vietnamese letters: ắ, ự and đ would come from another font than the letters beside them. */
const minchoVi = Noto_Serif_JP({ subsets: ['vietnamese', 'latin'] });

/** The print pages' lettering (Events and the lucky wheel), loaded once for both. */
export const printFont = (lang: Lang) => (lang === 'vi' ? minchoVi : mincho).className;
