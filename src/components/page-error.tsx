import { said } from '@/lib/lang-server';
import { ErrorBanner } from './error-banner';

/** For ?error= on a page: the address holds the English text, the reader sees their own language. Admin pages show ErrorBanner itself. */
export async function PageError({ error }: { error?: string }) {
  return error ? <ErrorBanner error={await said(error)} /> : null;
}
