'use client';
import { useEffect } from 'react';

/** Where the pointer is, from -1 to 1 across the window, on <html> as --px and --py: the scenery leans and Gió's eyes follow. */
export function PointerVars() {
  useEffect(() => {
    const root = document.documentElement;
    const move = (e: PointerEvent) => {
      root.style.setProperty('--px', ((e.clientX / innerWidth) * 2 - 1).toFixed(2));
      root.style.setProperty('--py', ((e.clientY / innerHeight) * 2 - 1).toFixed(2));
    };
    addEventListener('pointermove', move);
    return () => {
      removeEventListener('pointermove', move);
      root.style.removeProperty('--px');
      root.style.removeProperty('--py');
    };
  }, []);
  return null;
}
