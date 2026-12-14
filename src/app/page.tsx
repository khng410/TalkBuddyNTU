import { redirect } from 'next/navigation';
import { Home } from '@/components/home';
import { currentUserId } from '@/lib/session';

export default async function Start() {
  if (await currentUserId()) redirect('/meetings');
  return <Home />;
}
