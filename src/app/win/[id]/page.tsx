import { getT } from '@/lib/lang-server';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { Button } from '@/components/ui/button';
import { currentUserId } from '@/lib/session';
import { publicShare } from '@/lib/shares';
import { headline, pictureUrl, reason, SHAPES } from '@/lib/win-picture';

type Props = { params: Promise<{ id: string }> };
const load = cache(publicShare);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = await getT();
  const { id } = await params;
  const share = await load(id);
  if (!share) return { title: 'TalkBuddyNTU', robots: { index: false } };
  const title = headline(share, t);
  const description = t(`Won ${reason(share)} at TalkBuddyNTU, where NTU students practise speaking.`, `Nhận được ${reason(share, t)} tại TalkBuddyNTU, nơi sinh viên NTU luyện nói.`);
  // no og:url: Facebook would keep one preview for every state of the link, and hiding a name would not show
  const picture = { url: pictureUrl(id, 'wide', share), ...SHAPES.wide, alt: title };
  return {
    metadataBase: new URL(process.env.SITE_URL ?? 'https://talkbuddyntu.com'),
    title: `${title} - TalkBuddyNTU`,
    description,
    robots: { index: false },
    openGraph: { title, description, siteName: 'TalkBuddyNTU', type: 'website', images: [picture] },
    twitter: { card: 'summary_large_image', title, description, images: [picture] },
  };
}

export default async function WinPage({ params }: Props) {
  const t = await getT();
  const { id } = await params;
  const [share, me] = await Promise.all([load(id), currentUserId()]);
  if (!share) notFound();
  return (
    <div className="mx-auto grid max-w-4xl items-center gap-6 md:grid-cols-2 md:gap-10">
      {/* eslint-disable-next-line @next/next/no-img-element -- made for this page at this size */}
      <img src={pictureUrl(id, 'tall', share)} alt="" {...SHAPES.tall} className="mx-auto h-auto w-full max-w-sm rounded-2xl shadow-lg" />
      <div className="text-center md:text-left">
        <h1 className="mt-0 mb-2 wrap-anywhere">{headline(share, t)}</h1>
        <p className="text-muted-foreground mt-0 text-lg">{t('Won', 'Nhận được')} {reason(share, t)}.</p>
        <p className="mb-5">{t('At TalkBuddyNTU, students of Nha Trang University practise speaking in small classes and win things to wear.', 'Ở TalkBuddyNTU, sinh viên Trường Đại học Nha Trang luyện nói trong các lớp nhỏ và nhận những vật phẩm để trang trí hồ sơ.')}</p>
        <Button asChild className="bg-cta text-cta-foreground hover:bg-cta/85 h-12 rounded-full px-7 text-base font-bold">
          {me ? <Link href="/">{t('Go to my classes', 'Về trang chủ')}</Link> : <Link href="/login">{t('Join with your NTU account', 'Tham gia bằng tài khoản NTU')}</Link>}
        </Button>
      </div>
    </div>
  );
}
