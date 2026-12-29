import Link from 'next/link';
import { KINDS } from '@/lib/shop-view';
import { cn } from '@/lib/utils';

/** Tabs that filter a list of items by kind: the choice sits in the address as ?kind=. `base` may already hold other ?filters. */
export function KindTabs({ base, current }: { base: string; current: string }) {
  return (
    <nav aria-label="Kind of item" className="bg-card text-card-foreground mb-4 flex w-fit max-w-full flex-wrap gap-1 rounded-full border p-1 shadow-md">
      {KINDS.map(([kind, label]) => (
        <Link
          key={kind}
          href={kind === 'all' ? base : `${base}${base.includes('?') ? '&' : '?'}kind=${kind}`}
          scroll={false}
          aria-current={kind === current ? 'page' : undefined}
          className={cn('rounded-full px-3 py-1 text-sm font-semibold no-underline max-[26rem]:px-2', kind === current ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary')}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
