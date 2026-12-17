import Link from 'next/link';
import type { Role } from '@/lib/shop';
import { cn } from '@/lib/utils';

/** Two links that swap between the student shop and the tutor shop; `base` is the address with the filters, without ?shop= or ?page=. */
export function ShopSwitch({ current, base }: { current: Role; base: string }) {
  const to = (shop: Role) => `${base}${base.includes('?') ? '&' : '?'}shop=${shop}`;
  return (
    <nav aria-label="Which shop" className="bg-card text-card-foreground mb-4 flex w-fit max-w-full gap-1 rounded-full border p-1 shadow-md">
      {(['student', 'tutor'] as const).map((shop) => (
        <Link
          key={shop}
          href={to(shop)}
          aria-current={shop === current ? 'page' : undefined}
          className={cn('rounded-full px-3 py-1 text-sm font-semibold no-underline', shop === current ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary')}
        >
          {shop === 'student' ? 'Student shop' : 'Tutor shop'}
        </Link>
      ))}
    </nav>
  );
}
