import { getT } from '@/lib/lang-server';
import { Empty } from '@/components/empty';
import { SubmitButton } from '@/components/submit';
import Link from 'next/link';
import { isBlocked } from '@/lib/usable';
import { myWarnings } from '@/lib/integrity';
import { formatVN } from '@/lib/time';
import { signOut } from '../login/actions';
import { appellant } from './appellant';

export default async function Warnings() {
  const t = await getT();
  const user = await appellant();
  const warnings = await myWarnings(user.id);
  const blocked = isBlocked(user.blockedUntil) ? user.blockedUntil : null;
  return (
    <>
      <h1>{t('Your warnings', 'Cảnh cáo của bạn')}</h1>
      {blocked && (
        <>
          <p className="error" role="alert">{t(`Your account is blocked until ${formatVN(blocked)}. You can still appeal within 7 days of a warning.`, `Tài khoản của bạn bị khóa đến ${formatVN(blocked, 'vi')}. Bạn vẫn có thể khiếu nại trong 7 ngày kể từ khi nhận cảnh cáo.`)}</p>
          <form action={signOut}><SubmitButton look="quiet">{t('Sign out', 'Đăng xuất')}</SubmitButton></form>
        </>
      )}
      {warnings.length === 0 && <Empty title={t('You have no warnings.', 'Bạn không có cảnh cáo nào.')} />}
      <ul>
        {warnings.map((w) => (
          <li key={w.id}>
            <Link href={`/appeal/${w.id}`}>{formatVN(w.created_at, t.lang)}</Link>: {w.reason}
            {w.removed_at && t(' (removed)', ' (đã gỡ)')}
          </li>
        ))}
      </ul>
    </>
  );
}
