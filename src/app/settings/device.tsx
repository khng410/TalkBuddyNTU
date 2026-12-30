'use client';
import { LangToggle, useT } from '@/components/lang';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useSyncExternalStore } from 'react';
import { setMuted, useMuted } from '@/components/muted';
import { setStill, useStillChoice } from '@/components/still';


/** Choices kept in this browser; each one counts as soon as it is made. */
export function DeviceSettings() {
  const t = useT();
  const { theme, setTheme } = useTheme();
  // the server cannot know the browser's theme, so nothing is marked until the page is running
  const running = useSyncExternalStore(() => () => {}, () => true, () => false);
  const still = useStillChoice();
  const muted = useMuted();
  const themes = [['light', t('Light', 'Sáng'), Sun], ['dark', t('Dark', 'Tối'), Moon], ['system', t('System', 'Hệ thống'), Monitor]] as const;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="max-w-prose">
          <p className="m-0 font-semibold">{t('Language', 'Ngôn ngữ')}</p>
          <p className="text-muted-foreground m-0 text-sm">{t('Speaking cards and quiz questions stay in the language you are learning.', 'Thẻ nói và câu hỏi thử thách vẫn dùng ngôn ngữ bạn đang học.')}</p>
        </div>
        <LangToggle large />
      </div>
      <div role="radiogroup" aria-labelledby="appearance" className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="max-w-prose">
          <p id="appearance" className="m-0 font-semibold">{t('Appearance', 'Giao diện')}</p>
          <p className="text-muted-foreground m-0 text-sm">{t('System follows your phone or laptop.', 'Hệ thống: theo điện thoại hoặc máy tính của bạn.')}</p>
        </div>
        <div className="bg-muted grid w-full grid-cols-3 gap-1 rounded-xl p-1 sm:w-auto">
          {themes.map(([value, label, Icon]) => (
            <label key={value} className="has-checked:bg-card has-checked:text-foreground has-checked:ring-border has-focus-visible:ring-ring text-muted-foreground hover:text-foreground relative flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg px-4 font-semibold whitespace-nowrap max-sm:px-1 has-checked:shadow-sm has-checked:ring-1 has-focus-visible:ring-2">
              <input type="radio" name="theme" value={value} className="sr-only" checked={running && theme === value} onChange={() => setTheme(value)} />
              <Icon aria-hidden="true" className="size-4 shrink-0" /> {label}
            </label>
          ))}
        </div>
      </div>
      <Tick title={t('Reduce motion', 'Giảm chuyển động')} hint={t('Holds the sea and other animations still. If your phone or laptop already asks for less motion, they stay still either way.', 'Giữ biển và các hình động khác đứng yên. Nếu điện thoại hoặc máy tính của bạn đã bật giảm chuyển động thì chúng vẫn luôn đứng yên.')} checked={still} change={setStill} />
      <Tick title={t('Class sounds', 'Âm báo trong lớp')} hint={t('A soft tone in the class room for raised hands, people joining and changes to your mic or camera.', 'Một tiếng nhẹ trong phòng học khi có người giơ tay, có người vào lớp, hoặc micro và camera của bạn được bật tắt.')} checked={!muted} change={(on) => setMuted(!on)} />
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
