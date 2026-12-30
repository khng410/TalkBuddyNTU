import Link from 'next/link';
import type { Stat } from '@/components/stat-icons';
import { Practice } from '@/components/practice';
import { Button } from '@/components/ui/button';
import { SubmitButton } from '@/components/submit';
import { Section } from '@/components/section';
import { loadProfile, type Profile } from '@/lib/auth';
import { count } from '@/lib/count';
import { AppError } from '@/lib/errors';
import { getT } from '@/lib/lang-server';
import { memo, tutorNotes } from '@/lib/memo';
import { bookedIds, listOpenMeetings, listSignups, type Meeting } from '@/lib/meetings';
import { earnedPoints, pointsFrom } from '@/lib/points';
import { attendanceOf } from '@/lib/presence';
import { practiceCards } from '@/lib/practice';
import { anyDue } from '@/lib/word-memory';
import { nearestClass } from '@/lib/room-clock';
import { islandLine, tierFor } from '@/lib/island';
import { RULES } from '@/lib/settle';
import { formatVN, ranMinutes } from '@/lib/time';
import { attendanceReport, hasRated, ratingsFor } from '@/lib/safety';
import { looksFor } from '@/lib/shop';
import { Name } from '../../name';
import { blockStudent, confirmTicks, practised, rateMeeting, saveNote, saveNotes } from './actions';
import { LogbookView, MyNote, NotesForm, NotesRead, RateForm } from './logbook-view';

/** A finished class: what each person sees depends on their part in it. */
export async function Logbook({ meeting, user }: { meeting: Meeting; user: Profile }) {
  const { id } = meeting;
  const t = await getT();
  const hosting = meeting.tutor_id === user.id;
  const signups = await listSignups(id);
  const mine = signups.find((s) => s.user_id === user.id);
  // null for someone who did not take part
  const page = await memo(user.id, id).catch((e) => {
    if (e instanceof AppError) return null;
    throw e;
  });
  const came = hosting ? await attendanceReport(user.id, id) : [];
  const ratings = hosting || user.adminLevel !== 'none' ? await ratingsFor(user.id, id) : null;
  const notes = hosting ? await tutorNotes(id) : null;
  // what the tutor has written, whoever is reading it
  const shown = hosting ? notes : (page?.notes ?? null);
  const written = shown && (shown.words || shown.mistakes || shown.practise) ? shown : null;
  const attended = !hosting && mine?.status === 'joined' && (await attendanceOf(id))[user.id];
  const cards = attended ? practiceCards(page?.notes) : [];
  const [rated, openClasses, booked, finished] = await Promise.all([
    attended && hasRated(user.id, id),
    listOpenMeetings(),
    bookedIds(user.id),
    // the word reef sends students here when words come back, so the cards are out again then
    !!mine?.practised_at && cards.length > 0 && anyDue(user.id, id).then((due) => !due),
  ]);
  // a turn is given, not taken: someone who passed has one too
  const silent = (turns: number) =>
    t(`No speech detected${turns ? `, given ${count(turns, 'turn')}` : ''}. Tick if you heard them.`, `Không phát hiện tiếng nói${turns ? `, được mời nói ${turns} lượt` : ''}. Đánh dấu nếu bạn đã nghe bạn ấy nói.`);
  const next = nearestClass(openClasses.filter((m) => booked.has(m.id) || m.tutor_id === user.id), new Date().getTime());
  const tutor = await loadProfile(meeting.tutor_id);
  const looks = await looksFor([meeting.tutor_id]);
  const earned = await earnedPoints(user.id);
  // only someone with a part in the class is shown pearls; a student who never came has none on the way
  const hasPart = hosting || mine?.status === 'joined';
  const points = hasPart ? await pointsFrom(user.id, id) : 0;
  const waiting = meeting.counted && !meeting.paid_at && (hosting || !!attended);
  const pearls = hasPart && (points > 0 || waiting) ? { points, waiting, once: `pearls:${id}` } : undefined;
  // why there is nothing, said plainly: points come from attendance, not luck
  const noPoints =
    hasPart && !pearls
      ? !meeting.counted
        ? t(`This class did not count for points. It needs at least ${RULES.minMinutes} minutes and ${RULES.minStudents} students who stay for three quarters of it.`, `Buổi học này không được tính điểm. Lớp cần kéo dài ít nhất ${RULES.minMinutes} phút và có ${RULES.minStudents} sinh viên ở lại ba phần tư thời gian.`)
        : !hosting && !attended
          ? t('No points: you did not join this class.', 'Không có điểm: bạn không tham gia buổi học này.')
          : t('No points from this class. You need to stay for three quarters of it, and there is a daily limit.', 'Buổi học này không có điểm. Bạn cần ở lại ba phần tư thời gian, và mỗi ngày có giới hạn.')
      : null;

  const ran = ranMinutes(meeting.starts_at, meeting.ended_at ?? meeting.starts_at);
  const stats: [Stat, string][] = [['time', page && !hosting ? t(`${page.minutes} minutes for you`, `Bạn tham gia ${page.minutes} phút`) : t(count(ran, 'minute'), `${ran} phút`)]];
  if (page) stats.push(['students', t(count(page.attended.length, 'student'), `${page.attended.length} sinh viên`)]);
  if (ratings?.length) stats.push(['stars', (ratings.reduce((sum, r) => sum + r.stars, 0) / ratings.length).toFixed(1)]);
  if (hosting) stats.push(meeting.counted ? ['counted', t('Counted for points', 'Được tính điểm')] : ['uncounted', t('Did not count for points', 'Không được tính điểm')]);

  // the tutor gets everyone who booked, with the minutes of those who came and the block button
  const people = hosting
    ? signups.map((s) => {
        const there = came.find((c) => c.id === s.user_id);
        return {
          id: s.user_id,
          name: s.profiles.full_name,
          detail: there ? t(`${there.minutes} minutes`, `${there.minutes} phút`) : t('Did not come', 'Không đến'),
          action: (
            <form action={blockStudent.bind(null, id, s.user_id)} className="m-0">
              <SubmitButton look="danger" confirm={t(`Block ${s.profiles.full_name} from all your classes?`, `Chặn ${s.profiles.full_name} khỏi tất cả lớp của bạn?`)}>{t('Block', 'Chặn')}</SubmitButton>
            </form>
          ),
        };
      })
    : page?.attended.map((name, i) => ({ id: String(i), name }));

  return (
    <>
      <LogbookView
        topic={meeting.topic}
        about={meeting.about}
        language={meeting.language}
        level={meeting.level}
        startsAt={meeting.starts_at}
        tutor={<Name name={tutor.fullName} look={looks[meeting.tutor_id]} />}
        stats={stats}
        confirm={
          hosting && meeting.counted && !meeting.paid_at && (
            <Section title={t('Who took part?', 'Ai đã tham gia?')} className="border-cta">
              <form action={confirmTicks.bind(null, id)}>
                <p>{t('Untick anyone who did not take part. Ticked students who stayed long enough get points. If you send nothing within 24 hours, everyone who stayed long enough gets them.', 'Bỏ đánh dấu những ai không tham gia. Sinh viên được đánh dấu và ở lại đủ lâu sẽ nhận điểm. Nếu bạn không gửi trong 24 giờ, tất cả những ai ở lại đủ lâu đều nhận điểm.')}</p>
                {signups.filter((s) => s.status === 'joined').map((s) => (
                  <label key={s.user_id} className="row">
                    <input type="checkbox" name="took" value={s.user_id} defaultChecked={s.spoken_seconds !== 0} /> {s.profiles.full_name}
                    {s.spoken_seconds === 0 && <span className="text-muted-foreground text-sm font-normal">{silent(s.turns)}</span>}
                  </label>
                ))}
                <SubmitButton look="cta">{t('Confirm and give points', 'Xác nhận và cộng điểm')}</SubmitButton>
              </form>
            </Section>
          )
        }
        gioTier={tierFor(earned)}
        island={islandLine(earned, t)}
        // under the cards this line would give the answers away
        notesHint={cards.length ? t('Everything your tutor wrote', 'Mọi điều trợ giảng đã viết') : written ? [written.words, written.mistakes, written.practise].filter(Boolean).join(' · ') : hosting ? t('Nothing written yet', 'Chưa viết gì') : t('The tutor wrote no notes', 'Trợ giảng không viết ghi chú')}
        notesOpen={hosting && !written}
        notes={hosting ? <NotesForm notes={notes} action={saveNotes.bind(null, id)} /> : page?.notes && <NotesRead notes={page.notes} />}
        chat={page?.chat}
        people={people}
        practice={cards.length > 0 && <Practice cards={cards} finished={finished} finish={practised.bind(null, id)} />}
        rated={!!rated}
        rate={attended && !rated && <RateForm action={rateMeeting.bind(null, id)} />}
        ratings={ratings}
        pearls={pearls}
        myNote={page && <MyNote note={page.myNote} action={saveNote.bind(null, id)} />}
      />
      {noPoints && <p>{noPoints}</p>}
      {next ? (
        <Section title={t('Your next class', 'Lớp sắp tới của bạn')}>
          <p className="m-0"><Link href={`/meetings/${next.id}`} className="inline-block py-2.5 font-bold wrap-anywhere">{next.topic}</Link>, {formatVN(next.starts_at, t.lang)}</p>
        </Section>
      ) : (
        <Button asChild variant="outline" className="my-4 h-11 rounded-full px-5 font-bold">
          <Link href="/meetings">{t('Find your next class', 'Tìm lớp tiếp theo')}</Link>
        </Button>
      )}
      {(hosting || (mine && mine.status !== 'held')) && (
        <p><Link href={`/report?meeting=${id}`}>{t('Report a problem with this class', 'Báo cáo vấn đề ở lớp này')}</Link></p>
      )}
    </>
  );
}
