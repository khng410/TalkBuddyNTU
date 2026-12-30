'use client';
import { useT } from '@/components/lang';
import { ArrowUp } from 'lucide-react';
import { useSyncExternalStore } from 'react';

const watch = (changed: () => void) => {
  window.addEventListener('scroll', changed, { passive: true });
  return () => window.removeEventListener('scroll', changed);
};

/** Appears once the page is scrolled down a screenful or so. */
export function ToTop() {
  const t = useT();
  const down = useSyncExternalStore(watch, () => window.scrollY > 500, () => false);
  if (!down) return null;
  return (
    <button
      type="button"
      data-slot="to-top"
      aria-label={t('Back to top', 'Lên đầu trang')}
      title={t('Back to top', 'Lên đầu trang')}
      onClick={() => window.scrollTo({ top: 0 })}
      className="bg-primary text-primary-foreground animate-in fade-in zoom-in fixed right-4 bottom-20 z-40 grid size-12 cursor-pointer place-items-center rounded-full shadow-lg transition-transform hover:-translate-y-1"
    >
      <ArrowUp className="size-6" aria-hidden="true" />
    </button>
  );
}
