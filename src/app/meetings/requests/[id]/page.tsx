import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Empty } from '@/components/empty';
import { ErrorBanner, SuccessBanner } from '@/components/error-banner';
import { getRequest, isOpen } from '@/lib/requests';
import { signedIn } from '@/lib/web';
import { Share } from '../../[id]/share';
import { RequestCard } from '../card';

export default async function RequestPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; new?: string }> }) {
  const { id } = await params;
  const user = await signedIn(`/meetings/requests/${encodeURIComponent(id)}`);
  const { error, new: just } = await searchParams;
  const request = await getRequest(id);
  // a shared link keeps working once a tutor has taken it
  if (request?.meeting_id) redirect(`/meetings/${request.meeting_id}${error ? `?error=${encodeURIComponent(error)}` : ''}`);
  const back = <p><Link href="/meetings/requests" className="inline-block py-3">All requests</Link></p>;
  if (!request) {
    return (
      <>
        <ErrorBanner error={error} />
        <Empty title="This request is gone.">Everyone left it, or it was removed.</Empty>
        {back}
      </>
    );
  }
  const mine = request.people.includes(user.id);
  const open = isOpen(request);
  const missing = 3 - request.people.length;
  return (
    <>
      <ErrorBanner error={error} />
      {just && mine && open && (
        <SuccessBanner>
          {just === 'joined' ? 'You are in.' : 'Your request is on the board.'}{' '}
          {missing > 0 ? `Bring ${missing} ${missing === 1 ? 'friend' : 'friends'}: a tutor is more likely to take a full group.` : 'We email you when a tutor takes it.'}
        </SuccessBanner>
      )}
      <RequestCard request={request} user={user} page>
        {open && <Share path={`/meetings/requests/${request.id}`} title={request.topic} what="request" note="They sign in with their NTU Google account, then tap “Me too”." />}
      </RequestCard>
      {!open && <p><Link href="/meetings/requests/new" className="inline-block py-3 font-bold">Ask for another time</Link></p>}
      {back}
    </>
  );
}
