'use client';
import { useEffect } from 'react';
import { asPhase, seaPhase } from '@/lib/sea';

/** Puts the time of day on <html data-sea> for the scenery to read. `?sea=night` shows one on demand, until the tab is closed. */
export function SeaClock() {
  useEffect(() => {
    let asked = asPhase(new URLSearchParams(location.search).get('sea'));
    try {
      if (asked) sessionStorage.setItem('sea', asked);
      else asked = asPhase(sessionStorage.getItem('sea'));
    } catch {
      // storage blocked: the choice lasts until the next reload
    }
    const tick = () => {
      document.documentElement.dataset.sea = asked ?? seaPhase(new Date());
    };
    tick();
    const timer = setInterval(tick, 60_000);
    return () => clearInterval(timer);
  }, []);
  return null;
}
