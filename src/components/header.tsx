import Link from 'next/link';
import { signOut } from '@/app/login/actions';
import { Name } from '@/app/name';
import type { Profile } from '@/lib/auth';
import { myWarnings } from '@/lib/integrity';
import { looksFor } from '@/lib/shop';
import { Logo } from './logo';
import { DesktopNav, MobileNav, type NavLink } from './nav';
import { SubmitButton } from './submit';
import { ThemeToggle } from './theme';
import { Button } from './ui/button';

const adminPages: NavLink[] = [
  { href: '/admin/users', label: 'People' },
  { href: '/admin/tutors', label: 'Tutor applications' },
  { href: '/admin/cases', label: 'Cases' },
  { href: '/admin/log', label: 'Log' },
  { href: '/admin/flags', label: 'Flags' },
  { href: '/admin/suspicious', label: 'Suspicious' },
];
const ownerPages: NavLink[] = [
  { href: '/admin/items', label: 'Items' },
  { href: '/admin/settings', label: 'Points' },
];

export async function Header({ user }: { user: Profile | null }) {
  const [warnings, looks] = user ? await Promise.all([myWarnings(user.id), looksFor([user.id])]) : [[], {} as Awaited<ReturnType<typeof looksFor>>];
  const links: NavLink[] = user
    ? [
        { href: '/meetings', label: 'Classes' },
        { href: '/my-meetings', label: 'My classes' },
        { href: '/shop', label: 'Shop' },
        { href: '/profile', label: 'Profile' },
        { href: '/tutor/apply', label: user.tutorStatus === 'approved' ? 'Tutoring' : 'Become a tutor' },
        ...(warnings.length > 0 ? [{ href: '/appeal', label: 'Warnings' }] : []),
      ]
    : [
        { href: '/#how', label: 'How it works' },
        { href: '/#why', label: 'About' },
        { href: '/#faq', label: 'FAQ' },
        { href: '/#contact', label: 'Contact' },
      ];
  const admin = !user || user.adminLevel === 'none' ? [] : [...adminPages, ...(user.adminLevel === 'owner' ? ownerPages : [])];
  const look = user ? looks[user.id] : undefined;
  const who = user && <Name name={user.fullName} look={look} />;
  const out = user && (
    <form action={signOut} className="m-0">
      <SubmitButton look="quiet">Sign out</SubmitButton>
    </form>
  );

  return (
    <header className="bg-card/85 sticky top-0 z-30 border-b backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-4">
        <Link href="/">
          <Logo />
        </Link>
        <DesktopNav links={links} admin={admin} />
        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <ThemeToggle />
          {user ? (
            <div className="hidden items-center gap-3 text-sm font-semibold whitespace-nowrap lg:flex">
              {/* a long name would squeeze the links, so it waits for a wide screen */}
              <span className="hidden max-w-40 truncate xl:block">
                <Name name={user.fullName} look={look && { ...look, alumni: false }} />
              </span>
              {/* outside the truncated name, so it is never cut */}
              {look?.alumni && <span className="hidden rounded-full border px-2 text-xs font-bold xl:block">Alumni</span>}
              {out}
            </div>
          ) : (
            <Button asChild className="h-9 rounded-full px-3 max-[359px]:hidden sm:px-4">
              <Link href="/login">Sign in</Link>
            </Button>
          )}
          <MobileNav links={links} admin={admin}>
            {user && (
              <div className="mt-auto grid justify-items-start gap-2 lg:hidden">
                {who}
                {out}
              </div>
            )}
          </MobileNav>
        </div>
      </div>
    </header>
  );
}
