import Link from 'next/link';
import { ErrorBanner } from '@/components/error-banner';
import { DayGio } from '@/components/gio-place';
import { Mark } from '@/components/logo';
import { NightCamp } from '@/components/night-camp';
import { StatIcon, type Stat } from '@/components/stat-icons';
import { SubmitButton } from '@/components/submit';
import { PointerVars } from '@/components/pointer-vars';
import { signInAsAlumni, signInWithGoogle } from './actions';
import { Shore } from './shore';

const promises: [Stat, string][] = [['students', 'Small live classes'], ['stars', 'Approved tutors'], ['counted', 'Points for rewards']];

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    // Gió glides past the edge of her shore; the page must not scroll sideways for it
    <div className="mx-auto my-4 max-w-4xl overflow-x-clip md:my-10">
      <section className="bg-card grid grid-cols-1 rounded-3xl border text-center shadow-lg md:grid-cols-2">
        {/* Gió's shore: her beach by day, her lighthouse by night. A banner on a phone, half the card on wider screens */}
        <div className="sea-scene relative h-48 rounded-t-3xl bg-linear-to-b from-[var(--sky-top)] to-[var(--sky-low)] md:h-auto md:min-h-[28rem] md:rounded-l-3xl md:rounded-tr-none">
          <PointerVars />
          <Shore />
          <p className="bg-card absolute top-3 left-1/2 z-10 m-0 -translate-x-1/2 rounded-2xl border px-3 py-1 text-sm font-bold whitespace-nowrap shadow-sm">
            Chào bạn! Ready to speak?
          </p>
          <div className="sea-day absolute inset-x-0 top-12 bottom-0">
            <DayGio size="size-14 md:size-24" perch="right-[42%] bottom-[1rem] md:bottom-[1.5rem]" />
          </div>
          <div className="sea-night absolute inset-x-0 top-12 bottom-0 overflow-hidden rounded-bl-3xl">
            <NightCamp scene="w-56 md:w-full" />
          </div>
        </div>

        <div className="grid content-center justify-items-center gap-3 p-6 md:p-8">
          <Mark className="size-14" />
          <h1 className="m-0">Welcome</h1>
          <p className="text-muted-foreground m-0">Sign in and start speaking.</p>
          <ErrorBanner error={error} />
          <form action={signInWithGoogle} className="justify-items-center">
            <SubmitButton look="cta" className="h-auto min-h-12 rounded-full px-4 py-2 text-base whitespace-normal sm:px-6">Sign in with NTU Google account</SubmitButton>
          </form>
          <form action={signInAsAlumni} className="m-0 justify-items-center">
            <SubmitButton look="quiet" className="h-auto rounded-full py-2 text-sm whitespace-normal">Graduated? Sign in with your linked personal account</SubmitButton>
          </form>
          <p className="text-muted-foreground m-0 text-sm">Forgot your password? It&apos;s your NTU email password; contact NTU IT.</p>
          <p className="m-0 text-sm">
            <Link href="/privacy">Privacy</Link>
          </p>
        </div>
      </section>

      <ul className="m-0 mt-4 flex flex-wrap justify-center gap-2">
        {promises.map(([icon, text]) => (
          <li key={icon} className="bg-card flex items-center gap-2 rounded-full border py-1 pr-4 pl-2 text-sm font-bold shadow-sm">
            <StatIcon kind={icon} /> {text}
          </li>
        ))}
      </ul>
    </div>
  );
}
