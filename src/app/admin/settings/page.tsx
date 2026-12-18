import { ErrorBanner } from '@/components/error-banner';
import { SubmitButton } from '@/components/submit';
import { notFound } from 'next/navigation';
import { requireOwner } from '@/lib/auth';
import { RarityTag } from '@/components/shop-tile';
import { WheelSettingsForm } from '@/components/wheel-settings-form';
import { RARITIES, type Rarity } from '@/lib/rarity';
import { getSettings, listItems, updateSettings } from '@/lib/shop';
import { getWheelConfig, updateWheelConfig } from '@/lib/wheel';
import { missingRarities } from '@/lib/wheel-rules';
import { act, signedIn } from '@/lib/web';

async function save(form: FormData) {
  'use server';
  await act('/admin/settings', async () =>
    updateSettings((await requireOwner()).id, {
      studentPoints: Number(form.get('studentPoints')),
      tutorPoints: Number(form.get('tutorPoints')),
      dailyCap: Number(form.get('dailyCap')),
    }),
  );
}

async function saveWheel(form: FormData) {
  'use server';
  const numbers = (prefix: string) => Object.fromEntries(RARITIES.map((r) => [r, Number(form.get(`${prefix}_${r}`))])) as Record<Rarity, number>;
  await act('/admin/settings', async () =>
    updateWheelConfig((await requireOwner()).id, { on: form.get('on') === 'on', cost: Number(form.get('cost')), odds: numbers('odds'), dup: numbers('dup') }),
  );
}

export default async function Settings({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if ((await signedIn()).adminLevel !== 'owner') notFound();
  const { error } = await searchParams;
  const [s, wheel, items] = await Promise.all([getSettings(), getWheelConfig(), listItems()]);
  const gaps = missingRarities(items);
  return (
    <>
      <h1>Points</h1>
      <ErrorBanner error={error} />
      <form action={save}>
        <label>Points per student <input type="number" name="studentPoints" min={0} defaultValue={s.student_points} required /></label>
        <label>Points per tutor <input type="number" name="tutorPoints" min={0} defaultValue={s.tutor_points} required /></label>
        <label>Meetings that earn points, per person per day and role <input type="number" name="dailyCap" min={0} defaultValue={s.daily_cap} required /></label>
        <SubmitButton>Save</SubmitButton>
      </form>
      <h1>Lucky wheel</h1>
      <WheelSettingsForm config={wheel} action={saveWheel} />
      {gaps.length > 0 && (
        <section aria-labelledby="wheel-gaps" className="bg-card text-card-foreground mt-4 rounded-2xl border p-4 shadow-md">
          <h2 id="wheel-gaps" className="mt-0 mb-1 text-lg">Nothing on the wheel for</h2>
          <p className="text-muted-foreground mt-0 mb-3 text-sm">A roll that lands here gives a lower rarity instead; if nothing is lower, the spin is refused. Add items on the Items page.</p>
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
            {gaps.map((m) => (
              <li key={`${m.shop} ${m.rarity}`} className="bg-secondary flex items-center gap-2 rounded-full py-1 pr-3 pl-1.5 text-sm font-medium">
                <RarityTag rarity={m.rarity} /> {m.shop} shop
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
