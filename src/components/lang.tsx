'use client';
/** The language of the home page, kept outside React so the header switch and the page share it. */
import { usePathname } from 'next/navigation';
import { useSyncExternalStore } from 'react';
import { textIn, type Lang } from '@/lib/lang';

let current: Lang = 'en';
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const set = (l: Lang) => {
  current = l;
  listeners.forEach((fn) => fn());
};

export const useLang = (): [Lang, (l: Lang) => void] => [useSyncExternalStore(subscribe, () => current, () => 'en' as Lang), set];

/** For components in the browser; see getT() in lib/lang.ts. */
export const useT = () => textIn('en');

/** EN / VI, next to the light/dark switch; only the home page has two languages, so it shows only there. */
export function LangToggle() {
  const [lang, setLang] = useLang();
  if (usePathname() !== '/') return null;
  return (
    <div role="group" aria-label="Language" className="bg-muted flex gap-0.5 rounded-full p-0.5">
      {(['en', 'vi'] as const).map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={l === lang}
          onClick={() => setLang(l)}
          className={`focus-visible:ring-ring/50 h-8 min-w-9 max-[359px]:h-7 max-[359px]:min-w-6 max-[359px]:px-1 cursor-pointer touch-manipulation rounded-full px-2 text-xs font-bold outline-none focus-visible:ring-2 ${l === lang ? 'bg-card text-foreground ring-1 ring-border shadow-sm' : 'text-muted-foreground hover:bg-foreground/10'}`}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
