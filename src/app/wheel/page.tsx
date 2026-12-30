import { getT } from '@/lib/lang-server';
import { count } from '@/lib/count';
import Link from 'next/link';
import { PageError } from '@/components/page-error';
import { LuckyShop } from '@/components/lucky-shop';
import { Wheel } from '@/components/wheel';
import { requireUser } from '@/lib/auth';
import { activeItems, type Role } from '@/lib/shop';
import { act, signedIn } from '@/lib/web';
import { luckyBuy, wheelState } from '@/lib/wheel';
import { printFont } from '../print-font';

async function buyLucky(role: Role, itemId: string) {
  'use server';
  await act(role === 'tutor' ? '/wheel?for=tutor' : '/wheel', async () => luckyBuy((await requireUser()).id, itemId));
}

export default async function WheelPage({ searchParams }: { searchParams: Promise<{ error?: string; for?: string }> }) {
  const t = await getT();
  const user = await signedIn();
  const { error, for: asked } = await searchParams;
  const isTutor = user.tutorStatus === 'approved';
  const state = await wheelState(user.id, isTutor, await activeItems());
  const mine = state.roles.find((r) => r.role === asked) ?? state.roles[0];
  const { config } = state;
  const luckyItems = state.luckyItems.filter((i) => i.shop === mine.role);
  const goal = luckyItems[0] ? { name: luckyItems[0].name, price: luckyItems[0].lucky_price! } : null;

  return (
    <div className={`${printFont(t.lang)} ink ink-theme ink-paper -mx-4 -mt-6 overflow-hidden sm:mx-0 sm:mt-0 sm:rounded-2xl`}>
      <div className="px-4 pt-4 sm:px-6">
        <h1>{t('Lucky wheel', 'Vòng quay may mắn')}</h1>
        <PageError error={error} />
        <p className="mt-0 max-w-prose">
          {t(
            `A spin costs ${count(config.cost, 'point')} and can win a ${mine.role} shop item. Every spin also gives a lucky point, and lucky points buy items directly.`,
            `Mỗi lượt quay tốn ${config.cost} điểm và có thể trúng một vật phẩm của cửa hàng ${mine.role === 'tutor' ? 'trợ giảng' : 'sinh viên'}. Lượt nào cũng tặng thêm một điểm may mắn, và điểm may mắn mua được vật phẩm trực tiếp.`,
          )}{' '}
          <Link href="/about#faq">{t('How to earn points', 'Cách kiếm điểm')}</Link>
        </p>
        {isTutor && (
          <nav aria-label={t('Which wheel', 'Chọn vòng quay')} className="my-3 flex flex-wrap gap-2">
            {state.roles.map((r) => (
              <Link key={r.role} href={r.role === 'tutor' ? '/wheel?for=tutor' : '/wheel'} aria-current={r.role === mine.role ? 'page' : undefined} data-slot="button"
                className={`inline-flex min-h-11 items-center rounded-full border-[1.5px] border-[var(--wet)] px-4 font-bold ${r.role === mine.role ? 'bg-primary text-primary-foreground' : 'text-primary'}`}>
                {r.role === 'student' ? t('Student wheel', 'Vòng quay sinh viên') : t('Tutor wheel', 'Vòng quay trợ giảng')}
              </Link>
            ))}
          </nav>
        )}
      </div>
      <Wheel key={mine.role} role={mine.role} points={mine.points} lucky={mine.lucky} closed={mine.closed} on={config.on} cost={config.cost} odds={config.odds} dup={config.dup} goal={goal} font={printFont(t.lang)} />
      <div className="px-4 pb-6 sm:px-6">
        <h2>{t('Lucky shop', 'Cửa hàng may mắn')}</h2>
        <p className="mt-0">{t('Spend lucky points on these items. No luck needed.', 'Dùng điểm may mắn để đổi các vật phẩm này. Không cần hên xui.')}</p>
        <LuckyShop items={luckyItems} lucky={mine.lucky} closed={mine.closed} buy={buyLucky.bind(null, mine.role)} />
      </div>
    </div>
  );
}
