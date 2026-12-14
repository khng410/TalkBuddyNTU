import type { Metadata } from 'next';
import { Home } from '@/components/home';
import { currentUserId } from '@/lib/session';

export const metadata: Metadata = { title: 'About - TalkBuddyNTU' };

export default async function About() {
  return <Home signedIn={!!(await currentUserId())} />;
}
