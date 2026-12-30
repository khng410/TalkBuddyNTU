import { getT } from '@/lib/lang-server';
import Link from 'next/link';
import { cn } from '@/lib/utils';

/** The top of both lists: the title, the one coral button, and the switch between classes and requests. */
export async function Head({ on, requests, children }: { on: 'classes' | 'requests'; requests: number; children?: React.ReactNode }) {
  const t = await getT();
  const tabs = [
    { key: 'classes', href: '/meetings', label: t('Open classes', 'Lớp đang mở') },
    { key: 'requests', href: '/meetings/requests', label: t('Requests', 'Yêu cầu') },
  ];
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="m-0">{t('Classes', 'Lớp học')}</h1>
        {children}
      </div>
      <nav aria-label={t('Classes and requests', 'Lớp học và yêu cầu')} className="bg-card text-card-foreground my-4 flex w-fit max-w-full gap-1 rounded-full border p-1 shadow-md">
        {tabs.map(({ key, href, label }) => (
          <Link
            key={key}
            href={href}
            scroll={false}
            aria-current={key === on ? 'page' : undefined}
            className={cn('flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold no-underline', key === on ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary')}
          >
            {label}
            {key === 'requests' && requests > 0 && (
              <span className={cn('min-w-6 rounded-full px-1.5 py-0.5 text-center text-xs font-bold tabular-nums', on === 'requests' ? 'bg-primary-foreground text-primary' : 'bg-secondary text-secondary-foreground')}>{requests}</span>
            )}
          </Link>
        ))}
      </nav>
    </>
  );
}
