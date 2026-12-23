import { count } from '@/lib/count';
import Link from 'next/link';
import { ErrorBanner } from '@/components/error-banner';
import { LuckyShop } from '@/components/lucky-shop';
import { Wheel } from '@/components/wheel';
import { requireUser } from '@/lib/auth';
import { activeItems, type Role } from '@/lib/shop';
import { act, signedIn } from '@/lib/web';
import { luckyBuy, wheelState } from '@/lib/wheel';
import { mincho } from '../print-font';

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
  const luckyItems = state.luckyItems.filter((i) => i.shop === mine.role);
  const goal = luckyItems[0] ? { name: luckyItems[0].name, price: luckyItems[0].lucky_price! } : null;

  return (
    <div className={`${mincho.className} ink ink-theme ink-paper -mx-4 -mt-6 overflow-hidden sm:mx-0 sm:mt-0 sm:rounded-2xl`}>
      <div className="px-4 pt-4 sm:px-6">
        <h1>Lucky wheel</h1>
        <ErrorBanner error={error} />
        <p className="mt-0 max-w-prose">
          A spin costs {count(config.cost, 'point')} and can win a {mine.role} shop item.
          {' '}Every spin also gives a lucky point, and lucky points buy items directly. <Link href="/about#faq">How to earn points</Link>
        </p>
        {isTutor && (
          <nav aria-label="Which wheel" className="my-3 flex flex-wrap gap-2">
            {state.roles.map((r) => (
              <Link key={r.role} href={r.role === 'tutor' ? '/wheel?for=tutor' : '/wheel'} aria-current={r.role === mine.role ? 'page' : undefined} data-slot="button"
                className={`inline-flex min-h-11 items-center rounded-full border-[1.5px] border-[var(--wet)] px-4 font-bold ${r.role === mine.role ? 'bg-primary text-primary-foreground' : 'text-primary'}`}>
                {r.role === 'student' ? 'Student wheel' : 'Tutor wheel'}
              </Link>
            ))}
          </nav>
        )}
      </div>
      <Wheel key={mine.role} role={mine.role} points={mine.points} lucky={mine.lucky} closed={mine.closed} on={config.on} cost={config.cost} odds={config.odds} dup={config.dup} goal={goal} font={mincho.className} />
      <div className="px-4 pb-6 sm:px-6">
        <h2>Lucky shop</h2>
        <p className="mt-0">Spend lucky points on these items. No luck needed.</p>
        <LuckyShop items={luckyItems} lucky={mine.lucky} closed={mine.closed} buy={buyLucky.bind(null, mine.role)} />
      </div>
    </div>
  );
}
