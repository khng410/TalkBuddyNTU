import Link from 'next/link';
import { Empty } from '@/components/empty';
import { ProgressSea } from '@/components/progress-sea';
import { count } from '@/lib/count';
import { getT } from '@/lib/lang-server';
import { progressOf } from '@/lib/progress';
import { duration } from '@/lib/time';
import { signedIn } from '@/lib/web';

export default async function MyProgress() {
  const user = await signedIn('/progress');
  const [progress, t] = await Promise.all([progressOf(user.id), getT()]);
  const time = progress && duration(progress.total.minutes * 60, t);
  return (
    <>
      <h1>{t('My progress', 'Tiến bộ của tôi')}</h1>
      <p className="mt-0 max-w-prose">
        {progress && <>{t(`You have come to ${count(progress.total.classes, 'class', 'classes')} and spent ${time} there.`, `Bạn đã tham gia ${progress.total.classes} buổi học, tổng cộng ${time}.`)} </>}
        <span className="text-muted-foreground">{t('Only you can see this page.', 'Chỉ bạn xem được trang này.')}</span>
      </p>
      {progress ? (
        <ProgressSea {...progress} teaches={user.tutorStatus === 'approved'} />
      ) : (
        <Empty title={t('Your progress starts with your first class.', 'Tiến bộ của bạn bắt đầu từ buổi học đầu tiên.')}>
          <Link href="/meetings" className="inline-block py-3">{t('Find a class', 'Tìm lớp học')}</Link>
        </Empty>
      )}
    </>
  );
}
