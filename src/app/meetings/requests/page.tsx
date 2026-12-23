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
  const user = await signedIn('/meetings/requests');
  const [requests, missed] = await Promise.all([listRequests(user.id), missedRequests(user.id)]);
  return (
    <>
      <Head on="requests" requests={requests.length}>
        <Button asChild className="bg-cta text-cta-foreground hover:bg-cta/85 h-11 rounded-full px-5 font-bold">
          <Link href="/meetings/requests/new">
            <Plus /> Ask for a class
          </Link>
        </Button>
      </Head>
      <p className="max-w-prose">Want a class that is not here yet? Ask for it, or join a request. When a tutor takes it, everyone in it is booked.</p>
      {requests.length === 0 ? (
        <Empty title="No requests yet.">Ask for the first one: a language, a topic and a time.</Empty>
      ) : (
        <div className="my-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {requests.map((r) => <RequestCard key={r.id} request={r} user={user} />)}
        </div>
      )}
      {missed.length > 0 && (
        <>
          <h2>No tutor took {missed.length === 1 ? 'this one' : 'these'}</h2>
          <ul>
            {missed.map((r) => <li key={r.id}>{r.topic}, {formatVN(r.starts_at)}</li>)}
          </ul>
          <p className="text-muted-foreground text-sm">Try another time: evenings and weekends may suit more tutors.</p>
        </>
      )}
    </>
  );
}
