'use client';
import { createContext, useContext, useTransition } from 'react';
import { chooseLang } from '@/app/lang';
import { cn } from '@/lib/utils';
import { textIn, type Lang } from '@/lib/lang';

const Language = createContext<Lang>('vi');

/** In the layout, which reads the cookie, so the server and the browser always draw the same language. */
export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <Language value={lang}>{children}</Language>;
}

export const useLang = () => useContext(Language);

/** For components in the browser; on the server it is getT() in lib/lang-server.ts. */
export const useT = () => textIn(useLang());

/** EN / VI, next to the light/dark switch. */
export function LangToggle({ className, large }: { className?: string; large?: boolean }) {
  const lang = useLang();
  const t = useT();
  const [busy, start] = useTransition();
  return (
    <div role="group" aria-label={t('Language', 'Ngôn ngữ')} aria-busy={busy} className={cn('bg-muted flex w-fit gap-0.5 rounded-full p-0.5 aria-busy:opacity-60', className)}>
      {([['en', 'English'], ['vi', 'Tiếng Việt']] as const).map(([l, name]) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-label={large ? undefined : name}
          aria-pressed={l === lang}
          // not disabled while it works: that would take the keyboard focus away. A lost connection leaves the language as it was
          onClick={() => l !== lang && !busy && start(() => chooseLang(l).catch(() => {}))}
          className={`focus-visible:ring-ring/50 cursor-pointer touch-manipulation rounded-full font-bold outline-none focus-visible:ring-2 ${large ? 'h-11 px-5 text-sm' : 'h-8 min-w-9 px-2 text-xs max-[359px]:h-7 max-[359px]:min-w-6 max-[359px]:px-1'} ${l === lang ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-foreground/10'}`}
        >
          {large ? name : l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
