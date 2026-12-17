import Link from 'next/link';

/** First, previous, next and last links for a paged list; `base` is the address with its other filters, e.g. /shop?kind=hat. `param` names the page in the address. */
export function Pager({ base, page, pages, param = 'page' }: { base: string; page: number; pages: number; param?: string }) {
  if (pages <= 1) return null;
  const to = (p: number) => `${base}${base.includes('?') ? '&' : '?'}${param}=${p}`;
  // a link where there is somewhere to go, plain greyed text where there is not
  const step = (label: string, target: number, enabled: boolean) =>
    enabled ? (
      <Link href={to(target)}>{label}</Link>
    ) : (
      <span className="text-muted-foreground">{label}</span>
    );
  return (
    <nav aria-label="Pages" className="bg-card text-card-foreground my-4 flex w-fit max-w-full flex-wrap items-center gap-x-4 gap-y-1 rounded-full px-4 py-1.5 shadow-md">
      {step('First', 1, page > 1)}
      {step('Previous', page - 1, page > 1)}
      <span className="text-sm">
        Page {page} of {pages}
      </span>
      {step('Next', page + 1, page < pages)}
      {step('Last', pages, page < pages)}
    </nav>
  );
}
