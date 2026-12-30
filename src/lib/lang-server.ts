import 'server-only';
import { cookies } from 'next/headers';
import { LANG_COOKIE, langFrom, textIn } from './lang';
import { inLang } from './messages-vi';

/** The reader's language, for pages and actions. Not for scheduled jobs: those have no reader. */
export const getLang = async () => langFrom((await cookies()).get(LANG_COOKIE)?.value);
export const getT = async () => textIn(await getLang());

/** An error's text in the reader's language. The code, the log and the tests keep the English one. */
export const said = async (message: string) => inLang(message, await getLang());
