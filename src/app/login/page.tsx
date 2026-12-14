import Link from 'next/link';
import { signInWithGoogle } from './actions';

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <>
      <h1>Sign in</h1>
      {error && <p className="error" role="alert">{error}</p>}
      <form action={signInWithGoogle}>
        <button>Sign in with NTU Google account</button>
        <p>Forgot your password? It&apos;s your NTU email password; contact NTU IT.</p>
      </form>
      <p><Link href="/privacy">Privacy</Link></p>
    </>
  );
}
