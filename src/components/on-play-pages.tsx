'use client';
import { usePathname } from 'next/navigation';

/** The big reef is for the play pages; forms and admin tables do without it. */
export function OnPlayPages({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return /^\/(admin|report|appeal|tutor|settings|meetings\/(requests\/)?new)/.test(path) ? null : children;
}
