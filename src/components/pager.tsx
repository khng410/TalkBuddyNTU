'use client';
import { useT } from '@/components/lang';
import Link from 'next/link';

/** First, previous, next and last links for a paged list; `base` is the address with its other filters, e.g. /shop?kind=hat. `param` names the page in the address. With `onGo` the controls are buttons that call it (the page changes in the browser, no request); otherwise they are links. `scroll={false}` keeps the links from jumping to the top, for a list further down its page. */
export function Pager({ base, page, pages, param = 'page', scroll, onGo }: { base: string; page: number; pages: number; param?: string; scroll?: boolean; onGo?: (page: number) => void }) {
  const t = useT();
  if (pages <= 1) return null;
  const to = (p: number) => `${base}${base.includes('?') ? '&' : '?'}${param}=${p}`;
  // a link where there is somewhere to go, plain greyed text where there is not
  const step = (label: string, target: number, enabled: boolean) =>
    enabled && onGo ? (
      <button type="button" data-slot="page-link" onClick={() => onGo(target)} className="text-primary cursor-pointer font-semibold hover:underline">
        {label}
      </button>
    ) : enabled ? (
      <Link href={to(target)} scroll={scroll}>{label}</Link>
    ) : (
      <span className="text-muted-foreground">{label}</span>
    );
  return (
    <nav data-pager aria-label={t('Pages', 'Các trang')} className="bg-card text-card-foreground my-4 flex w-fit max-w-full flex-wrap items-center gap-x-3 gap-y-1 rounded-full px-3 py-1.5 shadow-md">
      {step(t('First', 'Đầu'), 1, page > 1)}
      {step(t('Previous', 'Trước'), page - 1, page > 1)}
      <span className="text-sm">
        {/* short on a phone, where the five links must fit on one line; screen readers always get the full words */}
        <span className="sm:hidden" aria-hidden="true">
          {page} / {pages}
        </span>
        <span className="max-sm:sr-only">
          {t(`Page ${page} of ${pages}`, `Trang ${page} trên ${pages}`)}
        </span>
      </span>
      {step(t('Next', 'Sau'), page + 1, page < pages)}
      {step(t('Last', 'Cuối'), pages, page < pages)}
    </nav>
  );
}
