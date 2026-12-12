import { signedIn } from '@/lib/web';

export default async function Home() {
  const user = await signedIn();
  return <h1>Welcome, {user.fullName}</h1>;
}
