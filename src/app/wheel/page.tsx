import Link from 'next/link';
import { ErrorBanner } from '@/components/error-banner';
import { LuckyShop } from '@/components/lucky-shop';
import { Wheel } from '@/components/wheel';
import { requireUser } from '@/lib/auth';
import { activeItems, type Role } from '@/lib/shop';
import { act, signedIn } from '@/lib/web';
import { luckyBuy, wheelState } from '@/lib/wheel';

async function buyLucky(role: Role, itemId: string) {
  'use server';
  await act(role === 'tutor' ? '/wheel?for=tutor' : '/wheel', async () => luckyBuy((await requireUser()).id, itemId));
}

export default async function WheelPage({ searchParams }: { searchParams: Promise<{ error?: string; for?: string }> }) {
  const user = await signedIn();
  const { error, for: asked } = await searchParams;
  const isTutor = user.tutorStatus === 'approved';
  const state = await wheelState(user.id, isTutor, await activeItems());
  const mine = state.roles.find((r) => r.role === asked) ?? state.roles[0];
  const { config } = state;

  return (
    <>
      <h1>Lucky wheel</h1>
      <ErrorBanner error={error} />
      {isTutor && (
        <nav aria-label="Which wheel" className="bg-card text-card-foreground mb-4 flex w-fit gap-1 rounded-full border p-1 shadow-md">
          {state.roles.map((r) => (
            <Link key={r.role} href={r.role === 'tutor' ? '/wheel?for=tutor' : '/wheel'} aria-current={r.role === mine.role ? 'page' : undefined}
              className={`rounded-full px-3 py-1 text-sm font-semibold ${r.role === mine.role ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary'}`}>
              {r.role === 'student' ? 'Student wheel' : 'Tutor wheel'}
            </Link>
          ))}
        </nav>
      )}
      <p className="mt-0">
        You have <strong>{mine.points}</strong> points. A spin costs {config.cost} and can win a {mine.role} shop item. A duplicate gives extra lucky points instead.
      </p>
      <Wheel key={mine.role} role={mine.role} points={mine.points} lucky={mine.lucky} closed={mine.closed} on={config.on} cost={config.cost} odds={config.odds} />
      <h2>Lucky shop</h2>
      <p className="mt-0">Spend lucky points on these items directly. You have {mine.lucky}.</p>
      <LuckyShop items={state.luckyItems.filter((i) => i.shop === mine.role)} lucky={mine.lucky} closed={mine.closed} buy={buyLucky.bind(null, mine.role)} />
    </>
  );
}
