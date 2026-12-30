'use client';
import { useT } from '@/components/lang';
import { useEffect, useSyncExternalStore } from 'react';

const REDUCED = '(prefers-reduced-motion: reduce)';
const chosen = () => localStorage.getItem('still') === 'yes';

/** Whether to hold still: ticked here, or asked for by the device. The CSS follows the same two (data-still in globals.css). */
export const isStill = () => chosen() || matchMedia(REDUCED).matches;

// the attribute on <html> changes with every choice, so the footer link, the Settings page and the scenes always agree
const watch = (changed: () => void) => {
  const observer = new MutationObserver(changed);
  observer.observe(document.documentElement, { attributeFilter: ['data-still'] });
  const device = matchMedia(REDUCED);
  device.addEventListener('change', changed);
  return () => {
    observer.disconnect();
    device.removeEventListener('change', changed);
  };
};
/** isStill(), kept up to date: an animation that starts in an effect stops as soon as this turns true. */
export const useStill = () => useSyncExternalStore(watch, isStill, () => false);
/** Only what the person ticked here, for the controls. */
export const useStillChoice = () => useSyncExternalStore(watch, chosen, () => false);

/** Holds the site still on this device, or lets it move again; remembered in the browser. */
export function setStill(on: boolean) {
  localStorage.setItem('still', on ? 'yes' : 'no');
  document.documentElement.toggleAttribute('data-still', on);
}

/** In the footer, which is on every page, so this is also what brings the choice back on opening the site. */
export function StillButton() {
  const t = useT();
  const still = useStillChoice();
  useEffect(() => {
    if (chosen()) setStill(true);
  }, []);
  return (
    <button type="button" data-slot="button" className="cursor-pointer underline" onClick={() => setStill(!still)}>
      {still ? t('Turn motion on', 'Bật chuyển động') : t('Reduce motion', 'Giảm chuyển động')}
    </button>
  );
}
