import { getT } from '@/lib/lang-server';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Empty } from '@/components/empty';
import { SuccessBanner } from '@/components/error-banner';
import { PageError } from '@/components/page-error';
import { getRequest, isOpen } from '@/lib/requests';
import { signedIn } from '@/lib/web';
import { Share } from '../../[id]/share';
import { RequestCard } from '../card';

export default async function RequestPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; new?: string }> }) {
  const t = await getT();
  const { id } = await params;
  const user = await signedIn(`/meetings/requests/${encodeURIComponent(id)}`);
  const { error, new: just } = await searchParams;
  const request = await getRequest(id);
  // a shared link keeps working once a tutor has taken it
  if (request?.meeting_id) redirect(`/meetings/${request.meeting_id}${error ? `?error=${encodeURIComponent(error)}` : ''}`);
  const back = <p><Link href="/meetings/requests" className="inline-block py-3">{t('All requests', 'Tất cả yêu cầu')}</Link></p>;
  if (!request) {
    return (
      <>
        <PageError error={error} />
        <Empty title={t('This request is gone.', 'Yêu cầu này không còn nữa.')}>{t('Everyone left it, or it was removed.', 'Mọi người đã rời đi, hoặc yêu cầu đã bị xóa.')}</Empty>
        {back}
      </>
    );
  }
  const mine = request.people.includes(user.id);
  const open = isOpen(request);
  const missing = 3 - request.people.length;
  return (
    <>
      <PageError error={error} />
      {just && mine && open && (
        <SuccessBanner>
          {just === 'joined' ? t('You are in.', 'Bạn đã tham gia.') : t('Your request is on the board.', 'Yêu cầu của bạn đã được đăng.')}{' '}
          {missing > 0 ? t(`Bring ${missing} ${missing === 1 ? 'friend' : 'friends'}: a tutor is more likely to take a full group.`, `Rủ thêm ${missing} bạn: trợ giảng dễ nhận nhóm đủ người hơn.`) : t('We email you when a tutor takes it.', 'Chúng mình sẽ gửi email khi có trợ giảng nhận.')}
        </SuccessBanner>
      )}
      <RequestCard request={request} user={user} page>
        {open && <Share path={`/meetings/requests/${request.id}`} title={request.topic} what="request" note={t('They sign in with their NTU Google account, then tap “Me too”.', 'Bạn ấy đăng nhập bằng tài khoản Google NTU rồi chạm “Tôi cũng muốn”.')} />}
      </RequestCard>
      {!open && <p><Link href="/meetings/requests/new" className="inline-block py-3 font-bold">{t('Ask for another time', 'Yêu cầu giờ khác')}</Link></p>}
      {back}
    </>
  );
}
