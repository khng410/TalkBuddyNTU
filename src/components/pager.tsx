import Link from 'next/link';

/** Previous and next links for a paged list; `base` is the address with its other filters, e.g. /shop?kind=hat. `param` names the page in the address. */
export function Pager({ base, page, pages, param = 'page' }: { base: string; page: number; pages: number; param?: string }) {
  if (pages <= 1) return null;
  const to = (p: number) => `${base}${base.includes('?') ? '&' : '?'}${param}=${p}`;
  return (
    <nav aria-label="Pages" className="bg-card text-card-foreground my-4 flex w-fit items-center gap-4 rounded-full px-4 py-1.5 shadow-md">
      {page > 1 ? <Link href={to(page - 1)}>Previous</Link> : <span className="text-muted-foreground">Previous</span>}
      <span className="text-sm">
        Page {page} of {pages}
      </span>
      {page < pages ? <Link href={to(page + 1)}>Next</Link> : <span className="text-muted-foreground">Next</span>}
    </nav>
  );
}
