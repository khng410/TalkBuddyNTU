import type { Metadata } from 'next';
import { Home } from '@/components/home';
import { getT } from '@/lib/lang-server';
import { currentUserId } from '@/lib/session';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t('About - TalkBuddyNTU', 'Giới thiệu - TalkBuddyNTU') };
}

export default async function About() {
  return <Home signedIn={!!(await currentUserId())} />;
}
