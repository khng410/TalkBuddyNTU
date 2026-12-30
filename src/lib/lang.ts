export type Lang = 'en' | 'vi';
export type T = (en: string, vi: string) => string;

/** Both texts stand where they are used, so neither can be forgotten: t('My classes', 'Lớp của tôi'). */
export const textIn = (lang: Lang): T => (en, vi) => (lang === 'vi' ? vi : en);

/** The language of a page made on the server. English until every page has its Vietnamese text; then the cookie decides. */
export const getT = async () => textIn('en');
