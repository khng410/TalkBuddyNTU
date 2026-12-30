import { getT } from '@/lib/lang-server';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { Empty } from '@/components/empty';
import { Button } from '@/components/ui/button';
import { listRequests, missedRequests } from '@/lib/requests';
import { formatVN } from '@/lib/time';
import { signedIn } from '@/lib/web';
import { Head } from '../head';
import { RequestCard } from './card';

export default async function Requests() {
  const t = await getT();
  const user = await signedIn('/meetings/requests');
  const [requests, missed] = await Promise.all([listRequests(user.id), missedRequests(user.id)]);
  return (
    <>
      <Head on="requests" requests={requests.length}>
        <Button asChild className="bg-cta text-cta-foreground hover:bg-cta/85 h-11 rounded-full px-5 font-bold">
          <Link href="/meetings/requests/new">
            <Plus /> {t('Ask for a class', 'Yêu cầu mở lớp')}
          </Link>
        </Button>
      </Head>
      <p className="max-w-prose">{t('Want a class that is not here yet? Ask for it, or join a request. When a tutor takes it, everyone in it is booked.', 'Chưa thấy lớp bạn cần? Hãy tạo yêu cầu, hoặc tham gia một yêu cầu có sẵn. Khi trợ giảng nhận, mọi người trong yêu cầu đều được đặt chỗ.')}</p>
      {requests.length === 0 ? (
        <Empty title={t('No requests yet.', 'Chưa có yêu cầu nào.')}>{t('Ask for the first one: a language, a topic and a time.', 'Hãy tạo yêu cầu đầu tiên: ngôn ngữ, chủ đề và giờ học.')}</Empty>
      ) : (
        <div className="my-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {requests.map((r) => <RequestCard key={r.id} request={r} user={user} />)}
        </div>
      )}
      {missed.length > 0 && (
        <>
          <h2>{t(`No tutor took ${missed.length === 1 ? 'this one' : 'these'}`, 'Chưa có trợ giảng nào nhận')}</h2>
          <ul>
            {missed.map((r) => <li key={r.id}>{r.topic}, {formatVN(r.starts_at, t.lang)}</li>)}
          </ul>
          <p className="text-muted-foreground text-sm">{t('Try another time: evenings and weekends may suit more tutors.', 'Hãy thử giờ khác: buổi tối và cuối tuần có thể hợp với nhiều trợ giảng hơn.')}</p>
        </>
      )}
    </>
  );
}
