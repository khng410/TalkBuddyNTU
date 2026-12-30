export type Lang = 'en' | 'vi';
/** t('My classes', 'Lớp của tôi'); `t.lang` is for dates and texts built elsewhere. */
export type T = ((en: string, vi: string) => string) & { lang: Lang };

/** Holds the choice for a year. Without it, or with anything else in it, the site is Vietnamese. */
export const LANG_COOKIE = 'lang';
export const langFrom = (cookie?: string): Lang => (cookie === 'en' ? 'en' : 'vi');

const texts: Record<Lang, T> = {
  en: Object.assign((en: string) => en, { lang: 'en' as const }),
  vi: Object.assign((_: string, vi: string) => vi, { lang: 'vi' as const }),
};
/** Both texts stand where they are used, so neither can be forgotten. */
export const textIn = (lang: Lang): T => texts[lang];
/** The default for texts built outside a page: tests, the log and scheduled jobs. */
export const EN = texts.en;
