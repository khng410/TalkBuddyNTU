'use client';
import { useEffect, useRef } from 'react';

/** The list of classes. After an island or "Show all" is tapped, the keyboard and the screen reader move here too: the link itself only scrolls. */
export function ListStart({ place, children }: { place: string; children: React.ReactNode }) {
  const list = useRef<HTMLElement>(null);
  const before = useRef(place);
  useEffect(() => {
    if (before.current !== place) list.current?.focus({ preventScroll: true });
    before.current = place;
  }, [place]);
  return (
    <section ref={list} id="classes" tabIndex={-1} aria-label={place ? `Your ${place} classes` : 'All your classes'} className="scroll-mt-20 outline-none">
      {children}
    </section>
  );
}
