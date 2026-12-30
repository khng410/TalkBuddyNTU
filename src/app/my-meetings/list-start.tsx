'use client';
import { useT } from '@/components/lang';
import { useEffect, useRef } from 'react';

/** The list of classes. After an island or "Show all" is tapped, the keyboard and the screen reader move here too: the link itself only scrolls. `place` is the same in both languages, so switching them moves nothing. */
export function ListStart({ place, name, children }: { place: string; name: string; children: React.ReactNode }) {
  const t = useT();
  const list = useRef<HTMLElement>(null);
  const before = useRef(place);
  useEffect(() => {
    if (before.current !== place) list.current?.focus({ preventScroll: true });
    before.current = place;
  }, [place]);
  return (
    <section ref={list} id="classes" tabIndex={-1} aria-label={place ? t(`Your ${name} classes`, `Các lớp ${name} của bạn`) : t('All your classes', 'Tất cả lớp của bạn')} className="scroll-mt-20 outline-none">
      {children}
    </section>
  );
}
