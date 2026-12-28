'use client';
import { usePathname } from 'next/navigation';

/** The big reef is for the play pages; forms and admin tables do without it, and My classes has a reef of its own. */
export function OnPlayPages({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return /^\/(admin|report|appeal|tutor|settings|my-meetings|meetings\/(requests\/)?new)/.test(path) ? null : children;
}
