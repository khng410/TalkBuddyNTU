import { RULES } from '@/lib/settle';

/** How far this week's goal is: two counted classes pay one class's points again. */
export function WeekGoal({ rows }: { rows: { what: string; classes: number; bonus: number }[] }) {
  return (
    <section className="bg-card text-card-foreground rounded-2xl border p-5 shadow-md">
      <h2 className="mt-0">This week</h2>
      {rows.map(({ what, classes, bonus }) => (
        <p key={what} className="my-2">
          <span className="font-semibold tabular-nums">{Math.min(classes, 2)} of 2 classes {what}.</span>{' '}
          {classes >= 2
            ? `Goal reached: your ${bonus} bonus points are in.`
            : `${classes === 1 ? 'One more class that counts earns' : 'Two classes that count earn'} ${bonus} bonus points.`}
        </p>
      ))}
      <p className="text-muted-foreground m-0 text-sm">
        A class counts when the tutor is there for {RULES.minMinutes} minutes and at least {RULES.minStudents} students stay for most of it.
        It is added here when its points arrive. The week starts on Monday.
      </p>
    </section>
  );
}
