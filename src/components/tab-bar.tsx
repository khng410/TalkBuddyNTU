'use client';
import { useT } from '@/components/lang';
import { BookOpen, CalendarDays, Gift, ShoppingBag, User } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const tabs = [
  ['/meetings', 'Classes', 'Lớp học', CalendarDays],
  ['/my-meetings', 'My classes', 'Của tôi', BookOpen],
  ['/shop', 'Shop', 'Cửa hàng', ShoppingBag],
  ['/events', 'Events', 'Sự kiện', Gift],
  ['/profile', 'Profile', 'Hồ sơ', User],
] as const;

/** The five places a student goes most, within thumb's reach on a phone. */
export function TabBar({ challenge }: { challenge: boolean }) {
  const t = useT();
  const path = usePathname();
  return (
    <nav aria-label={t('Quick links', 'Lối tắt')} className="tab-bar bg-card fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t pb-[env(safe-area-inset-bottom)] lg:hidden">
      {tabs.map(([href, en, vi, Icon]) => {
        const on = path === href || path.startsWith(`${href}/`) || (href === '/profile' && path === '/settings');
        return (
          <Link key={href} href={href} aria-current={on ? 'page' : undefined} className={cn('flex h-14 flex-col items-center justify-center gap-0.5 text-xs font-semibold', on ? 'text-primary' : 'text-muted-foreground')}>
            <span className="relative">
              <Icon aria-hidden="true" className="size-5" />
              {challenge && href === '/events' && <span className="bg-destructive absolute -top-0.5 -right-1 size-2 rounded-full" />}
            </span>
            {t(en, vi)}
            {challenge && href === '/events' && <span className="sr-only">{t(', today’s challenge is waiting', ', thử thách hôm nay đang chờ bạn')}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
