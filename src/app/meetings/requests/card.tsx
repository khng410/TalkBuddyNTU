import { getT } from '@/lib/lang-server';
import { CalendarDays, Hourglass, UserRound } from 'lucide-react';
import Link from 'next/link';
import { SeaAnimal } from '@/components/animals';
import { Shoal } from '@/components/shoal';
import { SubmitButton } from '@/components/submit';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { Profile } from '@/lib/auth';
import { HOST_HOURS, hoursBefore, joinWarning, MOST_PEOPLE } from '@/lib/request-rules';
import { isOpen, type ClassRequest } from '@/lib/requests';
import { animalFor } from '@/lib/sea';
import { formatVN } from '@/lib/time';
import { languageName } from '@/lib/tutor-options';
import { cn } from '@/lib/utils';
import { join, leave, remove } from './actions';

/** One request: on the board, and larger (`page`) on its own page with the share panel in `children`. */
export async function RequestCard({ request: r, user, page, children }: { request: ClassRequest; user: Profile; page?: boolean; children?: React.ReactNode }) {
  const t = await getT();
  const mine = r.people.includes(user.id);
  const open = isOpen(r);
  const tutor = user.tutorStatus === 'approved';
  const Title = page ? 'h1' : 'h2';
  return (
    <section className={cn('bg-card flex min-w-0 flex-col rounded-2xl border p-5 shadow-sm', page && 'my-4')}>
      <div>
      {/* floated, so a long topic flows around it */}
      <SeaAnimal kind={animalFor(r.language)} className="float-right ml-2 size-14" />
      <div className="flex flex-wrap gap-2">
        <Badge variant="secondary">{languageName(r.language, t)}</Badge>
        <Badge variant="outline">{r.level}</Badge>
        {r.wanted_tutor === user.id && <Badge>{t('For you', 'Dành cho bạn')}</Badge>}
        {mine && <Badge>{r.asked_by === user.id ? t('You asked', 'Bạn yêu cầu') : t('You are in', 'Bạn đã tham gia')}</Badge>}
      </div>
      <Title className={cn('mt-3 mb-2 wrap-break-word', !page && 'text-lg')}>
        {page ? r.topic : <Link href={`/meetings/requests/${r.id}`} className="text-foreground">{r.topic}</Link>}
      </Title>
      <div className="text-muted-foreground mb-3 grid gap-1 text-sm [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0 [&>span]:flex [&>span]:gap-2">
        <span><CalendarDays aria-hidden="true" />{formatVN(r.starts_at, t.lang)}</span>
        {r.tutorName && r.wanted_tutor !== user.id && <span><UserRound aria-hidden="true" />{t(`Hoping for ${r.tutorName}. Any tutor can take it.`, `Mong được học với ${r.tutorName}. Trợ giảng nào cũng có thể nhận.`)}</span>}
        <span><Hourglass aria-hidden="true" />{open ? t(`A tutor can take it until ${formatVN(hoursBefore(r.starts_at, HOST_HOURS))}`, `Trợ giảng có thể nhận đến ${formatVN(hoursBefore(r.starts_at, HOST_HOURS), 'vi')}`) : t('No tutor took this one in time.', 'Không có trợ giảng nào nhận kịp.')}</span>
      </div>
      </div>
      <Shoal people={r.people.length} />
      <div className="row mt-auto pt-4 [&_[data-slot=button]]:min-h-11 [&_[data-slot=button]]:rounded-full [&_[data-slot=button]]:px-5">
        {open && tutor && (
          <Button asChild className={page ? 'bg-cta text-cta-foreground hover:bg-cta/85 font-bold' : ''}>
            <Link href={`/meetings/new?request=${r.id}`} aria-label={t(`Host this: ${r.topic}`, `Nhận dạy: ${r.topic}`)}>{t('Host this', 'Nhận dạy')}</Link>
          </Button>
        )}
        {open && !mine && r.people.length < MOST_PEOPLE && (
          <form action={join.bind(null, r.id)}>
            <SubmitButton look={tutor ? 'quiet' : page ? 'cta' : 'main'} confirm={t('Join this request?', 'Tham gia yêu cầu này?')} confirmNote={joinWarning(t)} aria-label={t(`Me too: ${r.topic}`, `Tôi cũng muốn: ${r.topic}`)}>{t('Me too', 'Tôi cũng muốn')}</SubmitButton>
          </form>
        )}
        {open && mine && (
          <form action={leave.bind(null, r.id)}>
            <SubmitButton look="quiet" confirm={t('Leave this request?', 'Rời yêu cầu này?')} confirmNote={r.people.length === 1 ? t('You are the only one in it, so it will be removed.', 'Chỉ còn mình bạn, nên yêu cầu sẽ bị xóa.') : t('It stays open for the others.', 'Yêu cầu vẫn mở cho các bạn khác.')} aria-label={t(`Leave: ${r.topic}`, `Rời: ${r.topic}`)}>{t('Leave', 'Rời')}</SubmitButton>
          </form>
        )}
        {children}
      </div>
      {page && user.adminLevel !== 'none' && (
        <form action={remove.bind(null, r.id)} className="mt-4 flex flex-wrap items-center gap-3 border-t pt-4 text-sm">
          <span>Admin: {r.askerName ? `asked by ${r.askerName}` : 'the person who asked has left'}</span>
          <SubmitButton look="danger" confirm="Remove this request for everyone in it?">Remove</SubmitButton>
        </form>
      )}
    </section>
  );
}
