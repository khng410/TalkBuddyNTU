import { ChallengeCard } from '@/components/challenge-card';
import { Empty } from '@/components/empty';
import { SeaBanner } from '@/components/sea-banner';
import { StreakCard } from '@/components/streak-card';
import { Badge } from '@/components/ui/badge';
import { WeekGoal } from '@/components/week-goal';
import { bookedOn, challengeState, dayNumber, quizOf, taskOf } from '@/lib/challenge';
import { comingEvents } from '@/lib/events';
import { weekClasses } from '@/lib/points';
import { getSettings } from '@/lib/shop';
import { dayVN, formatDay } from '@/lib/time';
import { signedIn } from '@/lib/web';

export default async function Events() {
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
  const week = [{ what: 'attended', classes: attended, bonus: settings.student_points }];
  if (taught !== null) week.push({ what: 'taught', classes: taught, bonus: settings.tutor_points });
  const card = (e: (typeof events)[number]) => (
    <article key={e.id} className="bg-card text-card-foreground my-6 grid justify-items-start gap-2 rounded-2xl border p-5 shadow-sm">
      {e.starts_on <= today ? <Badge>On now, until {formatDay(e.ends_on)}</Badge> : <Badge variant="secondary">From {formatDay(e.starts_on)}</Badge>}
      <h2 className="m-0 text-lg wrap-anywhere">{e.title}</h2>
      <p className="m-0 max-w-prose whitespace-pre-line wrap-anywhere">{e.body}</p>
    </article>
  );
  return (
    <>
      <div className="relative mb-4 h-36 overflow-hidden rounded-2xl border bg-[#f7f1e1] sm:h-44 dark:bg-[#102a45]">
        <SeaBanner />
      </div>
      <h1>Events</h1>
      <div className="my-6 grid gap-6 lg:grid-cols-[3fr_2fr] lg:items-start">
        <ChallengeCard task={taskOf(today)} day={dayNumber(today)} booked={booked} questions={quizOf(today)} {...challenge} />
        <WeekGoal rows={week} />
      </div>
      {/* what an owner announced and is on now comes before the slow 30 days */}
      {events.filter((e) => e.starts_on <= today).map(card)}
      <StreakCard days={user.streak} />
      {events.filter((e) => e.starts_on > today).map(card)}
      {events.length === 0 && <Empty title="No other events right now." />}
    </>
  );
}
