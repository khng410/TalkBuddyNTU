import Link from 'next/link';
import { cn } from '@/lib/utils';

/** The top of both lists: the title, the one coral button, and the switch between classes, requests and practising alone. */
export function Head({ on, requests, children }: { on: 'classes' | 'requests'; requests: number; children?: React.ReactNode }) {
  const tabs = [
    { key: 'classes', href: '/meetings', label: 'Open classes' },
    { key: 'requests', href: '/meetings/requests', label: 'Requests' },
    { key: 'speak', href: '/speak', label: 'Talk with Gió' },
  ];
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="m-0">Classes</h1>
        {children}
      </div>
      <nav aria-label="Classes, requests and practice" className="bg-card text-card-foreground my-4 flex w-fit max-w-full gap-1 rounded-full border p-1 shadow-md">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={t.href}
            scroll={false}
            aria-current={t.key === on ? 'page' : undefined}
            className={cn('flex min-h-11 items-center gap-2 rounded-full px-2 text-center text-sm leading-tight font-semibold no-underline sm:px-4', t.key === on ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary')}
          >
            {t.label}
            {t.key === 'requests' && requests > 0 && (
              <span className={cn('min-w-6 rounded-full px-1.5 py-0.5 text-center text-xs font-bold tabular-nums', on === 'requests' ? 'bg-primary-foreground text-primary' : 'bg-secondary text-secondary-foreground')}>{requests}</span>
            )}
          </Link>
        ))}
      </nav>
    </>
  );
}
