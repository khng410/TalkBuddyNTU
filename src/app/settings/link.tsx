import { getT } from '@/lib/lang-server';
import { SubmitButton } from '@/components/submit';

type Go = () => void | Promise<void>;

export async function PersonalAccount({ personalEmail, link, unlink }: { personalEmail: string | null; link: Go; unlink: Go }) {
  const t = await getT();
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 sm:flex-nowrap">
      <div className="max-w-prose min-w-0">
        <h3 className="m-0 text-base">{t('Keep my account after graduation', 'Giữ tài khoản sau khi tốt nghiệp')}</h3>
        {personalEmail && <p className="m-0 font-semibold wrap-anywhere">{personalEmail}</p>}
        <p className="text-muted-foreground m-0 text-sm">
          {personalEmail ? t('Without it you cannot sign in once NTU closes your account.', 'Nếu gỡ, bạn sẽ không đăng nhập được khi NTU đóng tài khoản của bạn.') : t('Link a personal Google account and sign in with it once NTU closes yours.', 'Liên kết một tài khoản Google cá nhân để đăng nhập khi NTU đóng tài khoản trường của bạn.')}
        </p>
      </div>
      {personalEmail ? (
        <form action={unlink} className="m-0 shrink-0"><SubmitButton look="danger">{t('Remove', 'Gỡ')}</SubmitButton></form>
      ) : (
        <form action={link} className="m-0 shrink-0"><SubmitButton>{t('Link a personal Google account', 'Liên kết tài khoản Google cá nhân')}</SubmitButton></form>
      )}
    </div>
  );
}
