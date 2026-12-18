import { ErrorBanner } from '@/components/error-banner';
import { SubmitButton } from '@/components/submit';
import { notFound } from 'next/navigation';
import { requireOwner } from '@/lib/auth';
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
  const total = Math.round(RARITIES.reduce((sum, r) => sum + wheel.odds[r] * 100, 0)) / 100;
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
      <form action={saveWheel}>
        <label><input type="checkbox" name="on" defaultChecked={wheel.on} /> The wheel is on</label>
        <label>Points a spin costs <input type="number" name="cost" min={0} defaultValue={wheel.cost} required /></label>
        <h2>Chance of each rarity, in percent (must add up to 100; now {total})</h2>
        {RARITIES.map((r) => (
          <label key={r}>{r} <input type="number" name={`odds_${r}`} min={0} max={100} step={0.01} defaultValue={wheel.odds[r]} required /></label>
        ))}
        <h2>Extra lucky points when the prize is a duplicate (every spin also gives 1)</h2>
        {RARITIES.map((r) => (
          <label key={r}>{r} <input type="number" name={`dup_${r}`} min={0} defaultValue={wheel.dup[r]} required /></label>
        ))}
        <SubmitButton>Save the wheel</SubmitButton>
      </form>
      {missingRarities(items).length > 0 && (
        <>
          <h2>Nothing on the wheel for</h2>
          <p>A roll that lands here gives a lower rarity instead; if nothing is lower, the spin is refused. Add items on the Items page.</p>
          <ul>
            {missingRarities(items).map((m) => (
              <li key={`${m.shop} ${m.rarity}`}>{m.shop} shop: {m.rarity}</li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
