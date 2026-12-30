import { getT } from '@/lib/lang-server';
import { ChevronDown, Moon, Sailboat, ScrollText } from 'lucide-react';
import { ChallengeCard } from '@/components/challenge-card';
import { bookedOn, challengeState, dayNumber, quizOf, taskOf } from '@/lib/challenge';
import { comingEvents } from '@/lib/events';
import { weekClasses } from '@/lib/points';
import { RULES } from '@/lib/settle';
import { getSettings } from '@/lib/shop';
import { dayVN, formatDay } from '@/lib/time';
import { signedIn } from '@/lib/web';
import { printFont } from '../print-font';

/** One line of the lower half; it unrolls to say more. */
function Row({ title, mark, open, children }: { title: React.ReactNode; mark: React.ReactNode; open?: boolean; children: React.ReactNode }) {
  return (
    <details className="ink-row" open={open}>
      <summary>
        <span className="wrap-anywhere">{title}</span>
        <span aria-hidden="true" className="flex shrink-0 items-center gap-1">{mark}<ChevronDown className="ink-chevron ml-2 size-5" /></span>
      </summary>
      <div className="grid gap-2 pb-4">{children}</div>
    </details>
  );
}

export default async function Events() {
  const t = await getT();
  const user = await signedIn();
  const today = dayVN(new Date());
  const now = new Date().toISOString();
  const [events, challenge, booked, settings, attended, taught] = await Promise.all([
    comingEvents(),
    challengeState(user.id),
    taskOf(today) === 'book' ? bookedOn(user.id, today) : false,
    getSettings(),
    weekClasses(user.id, 'student', now),
    user.tutorStatus === 'approved' ? weekClasses(user.id, 'tutor', now) : null,
  ]);
  const week = [{ what: 'attended', said: t('attended', 'đã học'), classes: attended, bonus: settings.student_points }];
  if (taught !== null) week.push({ what: 'taught', said: t('taught', 'đã dạy'), classes: taught, bonus: settings.tutor_points });
  const days = Math.min(user.streak, 30);
  const announcement = (e: (typeof events)[number]) => (
    <Row key={e.id} open={e.starts_on <= today} mark={<ScrollText className="size-6" />}
      title={<>{e.title}<span className="block text-sm opacity-80">{e.starts_on <= today ? `${t('On now, until', 'Đang diễn ra, đến')} ${formatDay(e.ends_on, t.lang)}` : `${t('From', 'Từ')} ${formatDay(e.starts_on, t.lang)}`}</span></>}>
      <p className="m-0 max-w-prose whitespace-pre-line wrap-anywhere">{e.body}</p>
    </Row>
  );

  return (
    <div className={`${printFont(t.lang)} ink -mx-4 -mt-6 overflow-hidden sm:mx-0 sm:mt-0 sm:rounded-2xl lg:grid lg:grid-cols-[3fr_2fr]`}>
      <h1 className="sr-only">{t('Events', 'Sự kiện')}</h1>
      <ChallengeCard task={taskOf(today)} day={dayNumber(today)} booked={booked} questions={quizOf(today)} {...challenge} />
      <div className="ink-deep px-5 py-2">
        <h2 className="sr-only">{t('Weekly goal, gift and announcements', 'Mục tiêu tuần, quà tặng và thông báo')}</h2>
        {week.map(({ what, said, classes, bonus }) => (
          <Row key={what} title={t(`This week: ${Math.min(classes, 2)} of 2 classes ${said}`, `Tuần này: ${said} ${Math.min(classes, 2)}/2 lớp`)}
            mark={[0, 1].map((i) => <Sailboat key={i} className={`size-6 ${i < classes ? '' : 'opacity-35'}`} />)}>
            <p className="m-0">
              {classes >= 2
                ? t(`Goal reached: your ${bonus} bonus points are in.`, `Đạt mục tiêu: bạn đã nhận ${bonus} điểm thưởng.`)
                : t(`${classes === 1 ? 'One more class that counts earns' : 'Two classes that count earn'} ${bonus} bonus points.`, `${classes === 1 ? 'Thêm một lớp được tính nữa' : 'Hai lớp được tính'} là có ${bonus} điểm thưởng.`)}
            </p>
            <p className="m-0 text-sm opacity-80">
              {t(
                `A class counts when the tutor is there for ${RULES.minMinutes} minutes and at least ${RULES.minStudents} students stay for most of it. It is added here when its points arrive. The week starts on Monday.`,
                `Một lớp được tính khi trợ giảng có mặt ${RULES.minMinutes} phút và ít nhất ${RULES.minStudents} sinh viên ở lại gần hết buổi. Lớp được cộng vào đây khi điểm về. Tuần bắt đầu từ thứ Hai.`,
              )}
            </p>
          </Row>
        ))}
        {/* what is on now is already unrolled, and comes before the slow 30 days */}
        {events.filter((e) => e.starts_on <= today).map(announcement)}
        <Row title={t(`30-day gift: day ${days} of 30`, `Quà 30 ngày: ngày ${days}/30`)} mark={<Moon className="size-6" />}>
          <div aria-hidden="true" className="grid max-w-xs grid-cols-10 justify-items-center gap-y-2">
            {Array.from({ length: 30 }, (_, i) => (
              <span key={i} className={`size-4 rounded-full border border-current ${i < days ? 'bg-current' : 'opacity-50'}`} />
            ))}
          </div>
          <p className="m-0">
            {days === 30
              ? t('30 days done. Your gift is on its way.', 'Đủ 30 ngày rồi. Quà của bạn đang trên đường đến.')
              : t('Open TalkBuddyNTU 30 days in a row to get an item you cannot buy. Missing a day starts again.', 'Mở TalkBuddyNTU 30 ngày liên tiếp để nhận một vật phẩm không bán. Bỏ lỡ một ngày là tính lại từ đầu.')}
          </p>
        </Row>
        {events.filter((e) => e.starts_on > today).map(announcement)}
        {events.length === 0 && <p className="ink-row m-0 py-4 opacity-80">{t('No other events right now.', 'Hiện chưa có sự kiện nào khác.')}</p>}
      </div>
    </div>
  );
}
