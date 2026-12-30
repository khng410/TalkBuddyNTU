import { getT } from '@/lib/lang-server';
import { SeaAnimal } from '@/components/animals';
import { Booked } from '@/components/booked';
import { ClassFacts } from '@/components/class-facts';
import { Fold } from '@/components/fold';
import { ErrorBanner, SuccessBanner } from '@/components/error-banner';
import { PageError } from '@/components/page-error';
import { Section } from '@/components/section';
import { SubmitButton } from '@/components/submit';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { loadProfile } from '@/lib/auth';
import { turnout } from '@/lib/cancel';
import { getMeeting, listSignups, seatsTaken } from '@/lib/meetings';
import { animalFor, seatsLeft } from '@/lib/sea';
import { listBlocked } from '@/lib/safety';
import { looksFor } from '@/lib/shop';
import { FREE_HOURS, hoursBefore } from '@/lib/request-rules';
import { inLang } from '@/lib/messages-vi';
import { formatVN } from '@/lib/time';
import { languageName } from '@/lib/tutor-options';
import { signedIn } from '@/lib/web';
import { Name } from '../../name';
import { ClassBuilder } from '../class-builder';
import { adminCancel, blockStudent, cancel, cancelTurnout, confirm, join, leave, remove, restore, save } from './actions';
import { Countdown } from './countdown';
import { GetReady } from './get-ready';
import { Logbook } from './logbook';
import { Memo } from './memo';
import { RoomDoor } from './room-door';
import { Safety } from './safety';
import { Share } from './share';

async function Blocked({ name }: { name: string }) {
  const t = await getT();
  return (
    <SuccessBanner>
      {t(`${name} is now blocked from your classes. You can unblock them on the `, `${name} đã bị chặn khỏi các lớp của bạn. Bạn có thể bỏ chặn ở `)}
      <Link href="/tutor/apply">{t('Tutoring page', 'trang Trợ giảng')}</Link>.
    </SuccessBanner>
  );
}

export default async function MeetingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; blocked?: string; booked?: string }> }) {
  const t = await getT();
  const { id } = await params;
  const user = await signedIn(`/meetings/${id}`);
  const { error, blocked, booked } = await searchParams;
  const meeting = await getMeeting(id);
  if (!meeting) notFound();
  if (meeting.status === 'ended') {
    const gone = blocked && meeting.tutor_id === user.id ? (await listBlocked(user.id)).find((b) => b.id === blocked) : undefined;
    return (
      <>
        <PageError error={error} />
        {gone && <Blocked name={gone.name} />}
        <Logbook meeting={meeting} user={user} />
      </>
    );
  }
  const signups = await listSignups(id);
  const joined = signups.filter((s) => s.status === 'joined');
  const mine = signups.find((s) => s.user_id === user.id);
  const hosting = meeting.tutor_id === user.id;
  const held = mine?.status === 'held' && Date.parse(mine.hold_expires_at!) > new Date().getTime();
  const open = meeting.status === 'scheduled' || meeting.status === 'live';
  const poor = hosting && open ? await turnout(id) : null;
  const fromRequest = mine?.status === 'joined' && mine.from_request;
  const freeUntil = hoursBefore(meeting.starts_at, FREE_HOURS);
  const late = fromRequest && new Date().getTime() > freeUntil.getTime();
  const removed = signups.filter((s) => s.status === 'removed');
  // the name comes from the block list, never from the address bar
  const justBlocked = hosting && blocked ? (await listBlocked(user.id)).find((b) => b.id === blocked) : undefined;
  const looks = await looksFor([meeting.tutor_id, ...joined.map((s) => s.user_id)]);

  const isOpenToMe = open && (hosting || mine?.status === 'joined');
  const block = (studentId: string, name: string) => (
    <form action={blockStudent.bind(null, id, studentId)}>
      <SubmitButton look="danger" confirm={t(`Block ${name} from all your classes?`, `Chặn ${name} khỏi tất cả lớp của bạn?`)}>{t('Block', 'Chặn')}</SubmitButton>
    </form>
  );

  return (
    <>
      <PageError error={error} />
      {/* the address bar only asks: the card needs a real seat */}
      {booked && open && mine?.status === 'joined' && <Booked />}
      {justBlocked && <Blocked name={justBlocked.name} />}

      <Section className="border-t-primary border-t-4">
        <SeaAnimal kind={animalFor(meeting.language)} className="float-right ml-2 size-16" />
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">{languageName(meeting.language, t)}</Badge>
          <Badge variant="outline">{meeting.level}</Badge>
          {meeting.status === 'live' && <Badge className="bg-cta text-cta-foreground animate-pulse">{t('Live now', 'Đang diễn ra')}</Badge>}
        </div>
        <h1 className="mt-3">{meeting.topic}</h1>
        {meeting.about && <p className="whitespace-pre-line wrap-break-word">{meeting.about}</p>}
        {meeting.status === 'cancelled' && <ErrorBanner error={t('Cancelled: ', 'Đã hủy: ') + inLang(meeting.cancel_reason ?? '', t.lang)} />}
        <ClassFacts
          startsAt={meeting.starts_at}
          minutes={meeting.length_min}
          tutor={<Name name={(await loadProfile(meeting.tutor_id)).fullName} look={looks[meeting.tutor_id]} />}
          seats={seatsLeft(meeting.seats, await seatsTaken(id), t)}
        />

        {held && (
          <p>
            {t('Your seat is held for', 'Chỗ của bạn được giữ trong')} <Countdown until={mine!.hold_expires_at!} />.
          </p>
        )}
        {!hosting && open && mine?.status === 'joined' && <p className="text-primary font-semibold">{t('You are booked.', 'Bạn đã đặt chỗ.')}</p>}
        {!hosting && open && fromRequest && (
          <p className="text-sm">{late ? t('You asked for this class. If you do not come, you get a flag.', 'Bạn đã yêu cầu lớp này. Nếu vắng mặt, bạn sẽ bị gắn một cờ.') : t(`You asked for this class. You can give up your seat for free until ${formatVN(freeUntil)}. After that, or if you do not come, you get a flag.`, `Bạn đã yêu cầu lớp này. Bạn có thể trả chỗ miễn phí đến ${formatVN(freeUntil, 'vi')}. Sau đó, hoặc nếu vắng mặt, bạn sẽ bị gắn một cờ.`)}</p>
        )}
        {hosting && open && meeting.requested && <p className="text-sm">{t('Requested by students, so the topic, language, level and time are fixed.', 'Lớp do sinh viên yêu cầu nên chủ đề, ngôn ngữ, trình độ và giờ học được giữ nguyên.')}</p>}
        {mine?.status === 'removed' && <p className="error">{t('You were removed from this class.', 'Bạn đã bị đưa ra khỏi lớp này.')}</p>}

        <div className="row mt-4">
          {isOpenToMe && <RoomDoor meetingId={id} startsAt={meeting.starts_at} serverNow={new Date().getTime()} />}
          {!hosting && open && (!mine || (mine.status === 'held' && !held)) && (
            <form action={join.bind(null, id)}>
              <SubmitButton look="cta">{t('Book a seat', 'Đặt chỗ')}</SubmitButton>
            </form>
          )}
          {held && (
            <>
              <form action={confirm.bind(null, id)}>
                <SubmitButton look="cta">{t('Confirm booking', 'Xác nhận đặt chỗ')}</SubmitButton>
              </form>
              <form action={leave.bind(null, id)}>
                <SubmitButton look="quiet">{t('Release', 'Bỏ giữ chỗ')}</SubmitButton>
              </form>
            </>
          )}
          {!hosting && open && mine?.status === 'joined' && (
            <form action={leave.bind(null, id)}>
              <SubmitButton look="quiet" confirm={t('Give up your seat?', 'Trả chỗ của bạn?')} confirmNote={late ? t('It is less than 6 hours before the start. If you have not been in the room yet, you get a flag.', 'Chưa đầy 6 giờ nữa là đến giờ học. Nếu chưa từng vào phòng, bạn sẽ bị gắn một cờ.') : t('Someone else can then take it.', 'Bạn khác sẽ đăng ký được chỗ này.')}>{t('Give up my seat', 'Trả chỗ')}</SubmitButton>
            </form>
          )}
          {/* last in the row, so the panel it opens sits below all the buttons */}
          {open && (hosting || mine?.status === 'joined') && <Share path={`/meetings/${id}`} title={meeting.topic} what="class" note={t('They sign in with their NTU Google account, then book a seat of their own.', 'Bạn ấy đăng nhập bằng tài khoản Google NTU rồi tự đặt chỗ.')} />}
        </div>
      </Section>

      {isOpenToMe && <GetReady meeting={meeting} userId={user.id} />}

      {hosting && (
        <>
          {poor?.allowed && (
            <Section title={t('Poor turnout', 'Vắng nhiều')}>
              <form action={cancelTurnout.bind(null, id)}>
                <p>{t('Fewer than 70% arrived by minute 15. You can cancel without a flag. Tick students to flag them.', 'Đến phút 15, chưa đến 70% sinh viên có mặt. Bạn có thể hủy lớp mà không bị gắn cờ. Đánh dấu sinh viên bạn muốn gắn cờ.')}</p>
                {poor.absent.map((s) => (
                  <label key={s.id} className="row"><input type="checkbox" name="flag" value={s.id} /> {s.name}</label>
                ))}
                <label>{t('Reason', 'Lý do')} <input name="reason" maxLength={500} required /></label>
                <SubmitButton look="danger">{t('Cancel for poor turnout', 'Hủy vì vắng nhiều')}</SubmitButton>
              </form>
            </Section>
          )}
          <Section title={t('Students', 'Sinh viên')}>
            {joined.length === 0 && <p className="text-muted-foreground">{t('Nobody has signed up yet.', 'Chưa có ai đăng ký.')}</p>}
            <ul>
              {joined.map((s) => (
                <li key={s.user_id} className="row justify-between">
                  <Name name={s.profiles.full_name} look={looks[s.user_id]} />
                  <div className="row">
                    {open && <form action={remove.bind(null, id, s.user_id)}><SubmitButton look="quiet" confirm={t(`Remove ${s.profiles.full_name} from this class?`, `Đưa ${s.profiles.full_name} ra khỏi lớp này?`)}>{t('Remove', 'Đưa ra')}</SubmitButton></form>}
                    {block(s.user_id, s.profiles.full_name)}
                  </div>
                </li>
              ))}
            </ul>
            {removed.length > 0 && (
              <>
                <h3>{t('Removed', 'Đã đưa ra')}</h3>
                <ul>
                  {removed.map((s) => (
                    <li key={s.user_id} className="row justify-between">
                      <span>{s.profiles.full_name}</span>
                      <div className="row">
                        {open && <form action={restore.bind(null, id, s.user_id)}><SubmitButton look="quiet">{t('Let back in', 'Cho vào lại')}</SubmitButton></form>}
                        {block(s.user_id, s.profiles.full_name)}
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Section>
          {meeting.status === 'scheduled' && (
            <Fold title={t('Edit this class', 'Sửa lớp học')}>
              {/* a new key after a save, so the form starts again from what was saved */}
              <ClassBuilder key={JSON.stringify(meeting)} meeting={meeting} tutor={user.fullName} action={save.bind(null, id)} submit={t('Save', 'Lưu')} agreed={meeting.requested ? { ...meeting, people: joined.length } : undefined} />
            </Fold>
          )}
        </>
      )}

      <Memo meeting={meeting} user={user} />
      <Safety meeting={meeting} user={user} />

      {hosting && (meeting.status === 'scheduled' || (meeting.status === 'live' && Date.parse(meeting.starts_at) > new Date().getTime())) && (
        <Fold title={t('Cancel this class', 'Hủy lớp học')} className="border-destructive/40">
          <form action={cancel.bind(null, id)}>
            <p>{t('Less than 12 hours before the start, cancelling gives you a flag.', 'Nếu hủy khi còn chưa đầy 12 giờ là đến giờ học, bạn sẽ bị gắn một cờ.')}</p>
            <label>{t('Reason', 'Lý do')} <textarea name="reason" maxLength={500} required /></label>
            <SubmitButton look="danger">{t('Cancel this class', 'Hủy lớp học')}</SubmitButton>
          </form>
        </Fold>
      )}
      {open && !hosting && user.adminLevel !== 'none' && (
        <Section title="Admin" className="border-destructive/40">
          <form action={adminCancel.bind(null, id)}>
            <label className="max-sm:w-full">Reason for cancelling <input name="reason" maxLength={500} required /></label>
            <SubmitButton look="danger">{t('Cancel this class', 'Hủy lớp học')}</SubmitButton>
          </form>
        </Section>
      )}
    </>
  );
}
