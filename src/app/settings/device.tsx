'use client';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useSyncExternalStore } from 'react';
import { setMuted, useMuted } from '@/components/muted';
import { setStill, useStillChoice } from '@/components/still';

const THEMES = [['light', 'Light', Sun], ['dark', 'Dark', Moon], ['system', 'System', Monitor]] as const;

/** Choices kept in this browser; each one counts as soon as it is made. */
export function DeviceSettings() {
  const { theme, setTheme } = useTheme();
  // the server cannot know the browser's theme, so nothing is marked until the page is running
  const running = useSyncExternalStore(() => () => {}, () => true, () => false);
  const still = useStillChoice();
  const muted = useMuted();
  return (
    <>
      <div role="radiogroup" aria-labelledby="appearance" className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="max-w-prose">
          <p id="appearance" className="m-0 font-semibold">Appearance</p>
          <p className="text-muted-foreground m-0 text-sm">System follows your phone or laptop.</p>
        </div>
        <div className="bg-muted grid w-full grid-cols-3 gap-1 rounded-xl p-1 sm:w-auto">
          {THEMES.map(([value, label, Icon]) => (
            <label key={value} className="has-checked:bg-card has-checked:text-foreground has-checked:ring-border has-focus-visible:ring-ring text-muted-foreground hover:text-foreground relative flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg px-4 font-semibold has-checked:shadow-sm has-checked:ring-1 has-focus-visible:ring-2">
              <input type="radio" name="theme" value={value} className="sr-only" checked={running && theme === value} onChange={() => setTheme(value)} />
              <Icon aria-hidden="true" className="size-4 shrink-0" /> {label}
            </label>
          ))}
        </div>
      </div>
      <Tick title="Reduce motion" hint="Holds the sea and other animations still. If your phone or laptop already asks for less motion, they stay still either way." checked={still} change={setStill} />
      <Tick title="Class sounds" hint="A soft tone in the class room for raised hands, people joining and changes to your mic or camera." checked={!muted} change={(on) => setMuted(!on)} />
    </>
  );
}

function Tick({ title, hint, checked, change }: { title: string; hint: string; checked: boolean; change: (on: boolean) => void }) {
  return (
    <label className="min-h-11 cursor-pointer justify-between gap-6!">
      <span className="max-w-prose">
        <span className="block text-base font-semibold">{title}</span>
        <span className="text-muted-foreground block font-normal">{hint}</span>
      </span>
      <input type="checkbox" className="size-5! shrink-0" checked={checked} onChange={(e) => change(e.target.checked)} />
    </label>
  );
}
