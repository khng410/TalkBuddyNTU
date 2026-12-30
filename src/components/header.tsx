import { getT } from '@/lib/lang-server';
import { LogOut } from 'lucide-react';
import Link from 'next/link';
import { signOut } from '@/app/login/actions';
import { Name } from '@/app/name';
import type { Profile } from '@/lib/auth';
import { headerState } from '@/lib/shop';
import { LangToggle } from './lang';
import { Logo } from './logo';
import { MusicButton } from './music';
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
  { href: '/admin/events', label: 'Manage events' },
];

export async function Header({ user }: { user: Profile | null }) {
  const t = await getT();
  const state = user ? await headerState(user.id) : null;
  const links: NavLink[] = user
    ? [
        { href: '/meetings', label: t('Classes', 'Lớp học') },
        { href: '/my-meetings', label: t('My classes', 'Lớp của tôi') },
        { href: '/shop', label: t('Shop', 'Cửa hàng') },
        { href: '/wheel', label: t('Wheel', 'Vòng quay') },
        { href: '/events', label: t('Events', 'Sự kiện'), dot: !user.tickedToday },
        { href: '/profile', label: t('Profile', 'Hồ sơ') },
        { href: '/tutor/apply', label: user.tutorStatus === 'approved' ? t('Tutoring', 'Trợ giảng') : t('Become a tutor', 'Làm trợ giảng') },
        ...(state?.warnings ? [{ href: '/appeal', label: t('Warnings', 'Cảnh cáo') }] : []),
      ]
    : [
        { href: '/#how', label: t('How it works', 'Cách hoạt động') },
        { href: '/#why', label: t('About', 'Giới thiệu') },
        { href: '/#faq', label: t('FAQ', 'Hỏi đáp') },
        { href: '/#contact', label: t('Contact', 'Liên hệ') },
      ];
  const admin = !user || user.adminLevel === 'none' ? [] : [...adminPages, ...(user.adminLevel === 'owner' ? ownerPages : [])];
  const look = state?.look;
  const who = user && <Name name={user.fullName} look={look} />;
  const out = user && (
    <form action={signOut} className="m-0">
      {/* on a small laptop the links need the room, so there it is an icon */}
      <SubmitButton look="quiet">
        <LogOut aria-hidden="true" className="hidden lg:max-xl:block" />
        <span className="lg:max-xl:sr-only">{t('Sign out', 'Đăng xuất')}</span>
      </SubmitButton>
    </form>
  );

  return (
    <header className="bg-card/85 sticky top-0 z-30 border-b backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center gap-2 px-2 xl:max-w-6xl py-2.5 min-[400px]:px-4 sm:gap-3">
        <Link href="/">
          <Logo short={!!user} />
        </Link>
        <DesktopNav links={links} admin={admin} />
        <div className="ml-auto flex min-w-0 items-center gap-1 sm:gap-2">
          {/* signed in, a phone has it in the menu: the bar is full */}
          <LangToggle className={user ? 'hidden lg:flex' : undefined} />
          {user && <MusicButton />}
          <ThemeToggle />
          {user ? (
            <div className="hidden min-w-0 items-center gap-3 text-sm font-semibold whitespace-nowrap lg:flex">
              {/* a long name would squeeze the links, so it waits for a wide screen */}
              <span className="hidden max-w-40 min-w-0 truncate xl:block">
                <Name name={user.fullName} look={look && { ...look, alumni: false }} />
              </span>
              {/* outside the truncated name, so it is never cut */}
              {look?.alumni && <span className="hidden rounded-full border px-2 text-xs font-bold xl:block">{t('Alumni', 'Cựu SV')}</span>}
              {out}
            </div>
          ) : (
            <Button asChild className="h-9 rounded-full px-3 max-[479px]:hidden! sm:px-4">
              <Link href="/login">{t('Sign in', 'Đăng nhập')}</Link>
            </Button>
          )}
          <MobileNav links={user ? [...links, { href: '/progress', label: t('My progress', 'Tiến bộ của tôi') }, { href: '/settings', label: t('Settings', 'Cài đặt') }] : links} admin={admin}>
            {user && (
              <div className="mt-auto grid justify-items-start gap-3 lg:hidden">
                <LangToggle large />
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
