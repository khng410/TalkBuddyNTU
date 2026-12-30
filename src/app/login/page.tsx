import { getT } from '@/lib/lang-server';
import Link from 'next/link';
import { PageError } from '@/components/page-error';
import { DayGio } from '@/components/gio-place';
import { Mark } from '@/components/logo';
import { StatIcon, type Stat } from '@/components/stat-icons';
import { SubmitButton } from '@/components/submit';
import { PointerVars } from '@/components/pointer-vars';
import { classPath } from '@/lib/next-path';
import { signInAsAlumni, signInWithGoogle } from './actions';
import { NightShore } from './night-shore';
import { Shore } from './shore';


export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const t = await getT();
  const { error, next: asked } = await searchParams;
  // a shared class link or a reminder email's settings link: only those are kept, anything else is dropped
  const next = classPath(asked);
  const promises: [Stat, string][] = [
    ['students', t('Small live classes', 'Lớp trực tuyến nhóm nhỏ')],
    ['stars', t('Approved tutors', 'Trợ giảng được duyệt')],
    ['counted', t('Points for rewards', 'Tích điểm đổi quà')],
  ];
  return (
    // Gió flies across the whole stage; the page must not scroll sideways for it
    <div className="mx-auto my-4 max-w-5xl overflow-x-clip md:my-10">
      <section className="bg-card relative rounded-3xl border text-center shadow-lg md:flex md:min-h-[36rem] md:items-center md:justify-end md:bg-transparent md:p-8 md:shadow-none">
        {/* Gió's shore: her beach by day, her lighthouse by night. A banner on a phone; on wider screens the stage behind the whole card, which floats over the water */}
        <div className="sea-scene relative h-48 rounded-t-3xl bg-linear-to-b from-[var(--sky-top)] to-[var(--sky-low)] md:absolute md:inset-0 md:h-auto md:rounded-3xl">
          <PointerVars />
          <Shore error={Boolean(error)} />
          <p className="bg-card absolute top-3 left-1/2 z-10 m-0 -translate-x-1/2 md:left-[27%] rounded-2xl border px-3 py-1 text-sm font-bold whitespace-nowrap shadow-sm">
            {t('Chào bạn! Ready to speak?', 'Chào bạn! Sẵn sàng nói chưa?')}
          </p>
          {/* on a wide screen her sky is the open part beside the card, so she never passes behind it */}
          <div className="sea-day pointer-events-none absolute inset-x-0 top-12 bottom-0 md:right-[46%]">
            <DayGio size="size-14 md:size-24" perch="right-[42%] bottom-[1rem] md:right-auto md:bottom-[1.5rem] md:left-[24%]" />
          </div>
          <div className="sea-night absolute inset-0">
            <NightShore />
          </div>
        </div>

        <div className="grid content-center justify-items-center gap-3 p-6 md:relative md:z-10 md:w-[26rem] md:rounded-3xl md:border md:bg-card md:p-8 md:shadow-xl">
          <Mark className="size-14" />
          <h1 className="m-0">{t('Welcome', 'Chào mừng bạn')}</h1>
          <p className="text-muted-foreground m-0">{t('Sign in and start speaking.', 'Đăng nhập và bắt đầu nói.')}</p>
          <PageError error={error} />
          <form action={signInWithGoogle} className="justify-items-center">
            {next && <input type="hidden" name="next" value={next} />}
            <SubmitButton look="cta" className="h-auto min-h-12 rounded-full px-4 py-2 text-base whitespace-normal sm:px-6">{t('Sign in with NTU Google account', 'Đăng nhập bằng tài khoản Google NTU')}</SubmitButton>
          </form>
          <form action={signInAsAlumni} className="m-0 justify-items-center">
            {next && <input type="hidden" name="next" value={next} />}
            <SubmitButton look="quiet" className="h-auto rounded-full py-2 text-sm whitespace-normal">{t('Graduated? Sign in with your linked personal account', 'Đã tốt nghiệp? Đăng nhập bằng tài khoản cá nhân đã liên kết')}</SubmitButton>
          </form>
          <p className="text-muted-foreground m-0 text-sm">{t('Forgot your password? It’s your NTU email password; contact NTU IT.', 'Quên mật khẩu? Đó là mật khẩu email NTU của bạn; hãy liên hệ bộ phận CNTT của trường.')}</p>
          <p className="m-0 text-sm">
            <Link href="/privacy">{t('Privacy', 'Quyền riêng tư')}</Link>
          </p>
        </div>
      </section>

      <ul className="m-0 mt-4 flex flex-wrap justify-center gap-2">
        {promises.map(([icon, text]) => (
          <li key={icon} className="bg-card flex items-center gap-2 rounded-full border py-1 pr-4 pl-2 text-sm font-bold shadow-sm">
            <StatIcon kind={icon} /> {text}
          </li>
        ))}
      </ul>
    </div>
  );
}
