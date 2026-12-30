import { getT } from '@/lib/lang-server';
import type { Metadata, Viewport } from 'next';
import { LangProvider } from '@/components/lang';
import { Be_Vietnam_Pro } from 'next/font/google';
import Link from 'next/link';
import { CheckIn } from '@/components/check-in';
import { Header } from '@/components/header';
import { SeaClock } from '@/components/sea-clock';
import { Reef } from '@/components/reef';
import { SeaStrip } from '@/components/sea-strip';
import { Theme } from '@/components/theme';
import { ToTop } from '@/components/to-top';
import { OnPlayPages } from '@/components/on-play-pages';
import { StillButton } from '@/components/still';
import { TabBar } from '@/components/tab-bar';
import { requireUser } from '@/lib/auth';
import { AppError } from '@/lib/errors';
import { seaPhase } from '@/lib/sea';
import './globals.css';

const font = Be_Vietnam_Pro({ subsets: ['latin', 'vietnamese'], weight: ['400', '500', '600', '700', '800'], variable: '--font-vietnam' });

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f2f9fb' },
    { media: '(prefers-color-scheme: dark)', color: '#071826' },
  ],
};

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: 'TalkBuddyNTU', description: t('Practise speaking with tutors at Nha Trang University', 'Luyện nói ngoại ngữ cùng trợ giảng tại Trường Đại học Nha Trang') };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const t = await getT();
  const user = await requireUser().catch((e) => {
    if (e instanceof AppError) return null;
    throw e;
  });
  return (
    // the theme script sets the class before React starts; data-sea is here so the first paint has the right sky
    <html lang={t.lang} className={font.variable} data-sea={seaPhase(new Date())} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>
        <LangProvider lang={t.lang}>
        <Theme>
          <a href="#main" className="bg-card text-foreground focus-visible:ring-ring fixed top-2 left-2 z-50 -translate-y-20 rounded-lg px-4 py-2 font-semibold shadow-lg focus-visible:translate-y-0 focus-visible:ring-2">
            {t('Skip to content', 'Đến nội dung chính')}
          </a>
          <SeaClock />
          <Header user={user} />
          {/* signed in only: the home page has its own sea */}
          {user && <SeaStrip />}
          <main id="main" tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 scroll-mt-16 px-4 py-6 outline-none">{children}</main>
          {/* the browser skips drawing and animating it until it is scrolled near */}
          {user && <OnPlayPages><div className="reef-wrap [contain-intrinsic-size:auto_12rem] [content-visibility:auto]"><Reef /></div></OnPlayPages>}
          <footer className="text-muted-foreground border-t text-sm">
            <div className="mx-auto flex max-w-5xl flex-wrap justify-between gap-3 px-4 py-5">
              <span>{t('Every NTU student deserves a friendly place to practise speaking out loud.', 'Mọi sinh viên NTU đều xứng đáng có một nơi thân thiện để luyện nói.')}</span>
              <span className="flex flex-wrap gap-x-4 whitespace-nowrap">
                <Link href="/about">{t('About', 'Giới thiệu')}</Link>
                <a href="/about#contact">{t('Contact', 'Liên hệ')}</a>
                <Link href="/privacy">{t('Privacy', 'Quyền riêng tư')}</Link>
                <StillButton />
              </span>
            </div>
          </footer>
          <ToTop />
          {user && <TabBar challenge={!user.tickedToday} />}
          {user && <CheckIn />}
        </Theme>
        </LangProvider>
      </body>
    </html>
  );
}
