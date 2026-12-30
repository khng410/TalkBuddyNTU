'use client';
import { useT } from '@/components/lang';
import { ChevronDown, Menu } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from './ui/sheet';

export type NavLink = { href: string; label: string; dot?: boolean };
/** Something waiting behind the link. */
const Dot = () => (
  <>
    <span aria-hidden="true" className="bg-destructive ml-1 inline-block size-2 rounded-full align-top" />
    <span className="sr-only">{useT()(', today’s challenge is waiting', ', thử thách hôm nay đang chờ bạn')}</span>
  </>
);

const pill = 'rounded-full px-3 py-1.5 text-sm font-semibold transition-colors hover:bg-accent';
const here = (path: string, href: string) => path === href || path.startsWith(`${href}/`);
// a link to a section is left to the browser: Next's Link opens the page but does not reliably scroll there
const tag = (href: string) => (href.includes('#') ? 'a' : Link) as typeof Link;

/** The wide-screen links, with the admin pages under one menu. */
export function DesktopNav({ links, admin }: { links: NavLink[]; admin: NavLink[] }) {
  const t = useT();
  const path = usePathname();
  return (
    <nav aria-label={t('Main', 'Chính')} className="hidden items-center whitespace-nowrap lg:flex">
      {links.map((l) => {
        const To = tag(l.href);
        return (
          <To key={l.href} href={l.href} aria-current={here(path, l.href) ? 'page' : undefined} className={cn(pill, 'lg:px-1.5', here(path, l.href) && 'bg-secondary text-primary')}>
            {l.label}
            {l.dot && <Dot />}
          </To>
        );
      })}
      {admin.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger className={cn(pill, 'flex cursor-pointer items-center gap-1 lg:px-1.5', path.startsWith('/admin') && 'bg-secondary text-primary')}>
            Admin <ChevronDown className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            {admin.map((l) => (
              <DropdownMenuItem key={l.href} asChild>
                <Link href={l.href}>{l.label}</Link>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </nav>
  );
}

/** The same links as a slide-out menu on a phone. */
export function MobileNav({ links, admin, children }: { links: NavLink[]; admin: NavLink[]; children?: React.ReactNode }) {
  const t = useT();
  const path = usePathname();
  const item = (l: NavLink) => {
    const To = tag(l.href);
    return (
      <SheetClose key={l.href} asChild>
        <To href={l.href} className={cn(pill, 'text-base', here(path, l.href) && 'bg-secondary text-primary')}>
          {l.label}
          {l.dot && <Dot />}
        </To>
      </SheetClose>
    );
  };
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon-lg" className="lg:hidden" aria-label="Menu">
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent className="overflow-y-auto p-4" aria-describedby={undefined}>
        <SheetTitle>Menu</SheetTitle>
        <nav aria-label={t('Main', 'Chính')} className="grid gap-1">
          {links.map(item)}
          {admin.length > 0 && <p className="text-muted-foreground mb-0 px-3 text-xs font-bold uppercase">Admin</p>}
          {admin.map(item)}
        </nav>
        {children}
      </SheetContent>
    </Sheet>
  );
}
