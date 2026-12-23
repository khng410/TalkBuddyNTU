'use client';
import { useEffect, useSyncExternalStore } from 'react';

// the attribute on <html> is the one truth, so the footer link and the profile's tick box always agree
const watch = (changed: () => void) => {
  const observer = new MutationObserver(changed);
  observer.observe(document.documentElement, { attributeFilter: ['data-still'] });
  return () => observer.disconnect();
};
const useStill = () => useSyncExternalStore(watch, () => document.documentElement.hasAttribute('data-still'), () => false);

/** Holds the site still on this device, or lets it move again; remembered in the browser. */
function setStill(on: boolean) {
  localStorage.setItem('still', on ? 'yes' : 'no');
  document.documentElement.toggleAttribute('data-still', on);
}

/** In the footer, which is on every page, so this is also what brings the choice back on opening the site. */
export function StillButton() {
  const still = useStill();
  useEffect(() => {
    if (localStorage.getItem('still') === 'yes') setStill(true);
  }, []);
  return (
    <button type="button" data-slot="button" className="cursor-pointer underline" onClick={() => setStill(!still)}>
      {still ? 'Turn motion on' : 'Reduce motion'}
    </button>
  );
}

/** The same choice on the profile page, where people look for settings. */
export function MotionCard() {
  const still = useStill();
  return (
    <section className="bg-card text-card-foreground my-6 rounded-2xl border p-5 shadow-md">
      <h2 className="mt-0">Motion</h2>
      <label className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold">
        <input type="checkbox" checked={still} onChange={(e) => setStill(e.target.checked)} /> Reduce motion
      </label>
      <p className="text-muted-foreground m-0 text-sm">Holds the sea and other animations still on this device. It saves as soon as you tick it.</p>
    </section>
  );
}
