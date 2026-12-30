'use client';
import { useT } from '@/components/lang';
import { Moon, Sun } from 'lucide-react';
import { ThemeProvider, useTheme } from 'next-themes';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Wave } from './ocean-scene';
import { isStill } from './still';
import { Button } from './ui/button';

export function Theme({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" disableTransitionOnChange>
      {children}
    </ThemeProvider>
  );
}

/** Switching plays a sunset (to dark) or a sunrise (to light); the colours change while the sky covers the page. */
export function ThemeToggle() {
  const t = useT();
  const { resolvedTheme, setTheme } = useTheme();
  const [sky, setSky] = useState<'set' | 'rise' | null>(null);

  function toggle() {
    const next = resolvedTheme === 'dark' ? 'light' : 'dark';
    if (isStill()) return setTheme(next);
    if (sky) return;
    setSky(next === 'dark' ? 'set' : 'rise');
    setTimeout(() => setTheme(next), 800);
    setTimeout(() => setSky(null), 1800);
  }

  return (
    <>
      <Button type="button" variant="ghost" size="icon-lg" aria-label={t('Switch light or dark', 'Đổi giao diện sáng hoặc tối')} onClick={toggle}>
        <Moon className="dark:hidden" />
        <Sun className="hidden dark:block" />
      </Button>
      {/* on the body, so nothing around the button can box it in */}
      {sky &&
        createPortal(
          <div className={`sky sky-${sky}`} aria-hidden="true">
            <div className="sky-sun" />
            <div className="absolute inset-x-0 bottom-0 h-[18%] bg-[#1d3a5f]">
              <Wave className="sea-wave bottom-full h-8! [animation-duration:6s]" fill="#1d3a5f" />
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
