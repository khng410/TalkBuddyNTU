import Link from 'next/link';
import { ErrorBanner } from '@/components/error-banner';
import { Mark } from '@/components/logo';
import { SubmitButton } from '@/components/submit';
import { Card, CardContent } from '@/components/ui/card';
import { signInWithGoogle } from './actions';

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <Card className="mx-auto my-10 max-w-md text-center">
      <CardContent className="grid justify-items-center gap-3">
        <Mark className="size-16" />
        <h1 className="m-0">Welcome</h1>
        <p className="text-muted-foreground m-0">Sign in and start speaking.</p>
        <ErrorBanner error={error} />
        <form action={signInWithGoogle} className="justify-items-center">
          <SubmitButton look="cta" className="h-12 rounded-full px-6 text-base">Sign in with NTU Google account</SubmitButton>
        </form>
        <p className="text-muted-foreground text-sm">Forgot your password? It&apos;s your NTU email password; contact NTU IT.</p>
        <p className="m-0 text-sm">
          <Link href="/privacy">Privacy</Link>
        </p>
      </CardContent>
    </Card>
  );
}
