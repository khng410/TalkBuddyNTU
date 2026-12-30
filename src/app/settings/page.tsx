import { getT } from '@/lib/lang-server';
import { ArrowLeft } from 'lucide-react';
import { headers } from 'next/headers';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { PageError } from '@/components/page-error';
import { Button } from '@/components/ui/button';
import { linkPersonal, unlinkPersonal } from '@/lib/accounts';
import { requireUser } from '@/lib/auth';
import { setReminder } from '@/lib/reminders';
import { act, signedIn } from '@/lib/web';
import { sharesOf } from '@/lib/shares';
import { DeviceSettings } from './device';
import { LetterChoice } from './letter';
import { PersonalAccount } from './link';
import { Reminder } from './reminder';
import { SharedWin } from './shared';

const run = (change: (userId: string) => Promise<unknown>) => act('/settings', async () => change((await requireUser()).id));
async function link() {
  'use server';
  const origin = (await headers()).get('origin')!;
  await run(async () => redirect(await linkPersonal(origin)));
}
async function unlink() {
  'use server';
  await run(unlinkPersonal);
}
async function remind(form: FormData) {
  'use server';
  const minutes = form.get('minutes');
  await run((id) => setReminder(id, minutes === 'off' ? null : Number(minutes)));
}

export default async function Settings({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const t = await getT();
  const user = await signedIn('/settings');
  const [{ error }, shares] = await Promise.all([searchParams, sharesOf(user.id)]);
  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1>{t('Settings', 'Cài đặt')}</h1>
        <Button asChild variant="outline" className="h-11 px-4">
          <Link href="/profile"><ArrowLeft aria-hidden="true" /> {t('Back to profile', 'Về hồ sơ')}</Link>
        </Button>
      </div>
      <PageError error={error} />
      <Group title={t('On this device', 'Trên thiết bị này')} hint={t('Saved in this browser as soon as you choose.', 'Được lưu trong trình duyệt này ngay khi bạn chọn.')}><DeviceSettings /></Group>
      <Group title={t('Emails', 'Email')} hint={`${t('Sent to', 'Gửi đến')} ${user.email}${user.personalEmail ? ` ${t('and', 'và')} ${user.personalEmail}` : ''}. ${t('Cancellations and warnings always arrive.', 'Thông báo hủy lớp và cảnh cáo luôn được gửi.')}`}>
        <Reminder minutes={user.remindMinutes} save={remind} />
      </Group>
      <Group title={t('Gió’s letters', 'Thư của Gió')} hint={t('One a week, on My classes, once you have been to a class.', 'Mỗi tuần một lá, ở trang Lớp của tôi, sau khi bạn đã học ít nhất một buổi.')}><LetterChoice on={user.letterAi === true} /></Group>
      {shares.length > 0 && (
        <Group title={t('Shared wins', 'Phần thưởng đã chia sẻ')} hint={t('Anyone with the link can see these. A change shows within 5 minutes; Facebook, X and others may keep an old preview.', 'Ai có liên kết đều xem được. Thay đổi hiện ra trong vòng 5 phút; Facebook, X và nơi khác có thể giữ bản xem trước cũ.')}>
          {shares.map(({ item, ...share }) => <SharedWin key={share.id} share={share} item={item} />)}
        </Group>
      )}
      <Group title={t('Account', 'Tài khoản')}><PersonalAccount personalEmail={user.personalEmail} link={link} unlink={unlink} /></Group>
    </div>
  );
}

function Group({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="my-8">
      <h2 className={hint ? 'mt-0 mb-1' : 'mt-0 mb-3'}>{title}</h2>
      {hint && <p className="text-muted-foreground mt-0 mb-3 text-sm wrap-anywhere">{hint}</p>}
      <div className="bg-card text-card-foreground divide-y rounded-2xl border px-5 shadow-xs *:py-5!">{children}</div>
    </section>
  );
}
