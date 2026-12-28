import { ArrowLeft } from 'lucide-react';
import { headers } from 'next/headers';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ErrorBanner } from '@/components/error-banner';
import { Button } from '@/components/ui/button';
import { linkPersonal, unlinkPersonal } from '@/lib/accounts';
import { requireUser } from '@/lib/auth';
import { setReminder } from '@/lib/reminders';
import { act, signedIn } from '@/lib/web';
import { sharesOf } from '@/lib/shares';
import { DeviceSettings } from './device';
import { LetterChoice } from './letter';
import { PersonalAccount } from './link';
import { Reminder } from './reminder';
import { SharedWin } from './shared';

const run = (change: (userId: string) => Promise<unknown>) => act('/settings', async () => change((await requireUser()).id));
async function link() {
  'use server';
  const origin = (await headers()).get('origin')!;
  await run(async () => redirect(await linkPersonal(origin)));
}
async function unlink() {
  'use server';
  await run(unlinkPersonal);
}
async function remind(form: FormData) {
  'use server';
  const minutes = form.get('minutes');
  await run((id) => setReminder(id, minutes === 'off' ? null : Number(minutes)));
}

export default async function Settings({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await signedIn('/settings');
  const [{ error }, shares] = await Promise.all([searchParams, sharesOf(user.id)]);
  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1>Settings</h1>
        <Button asChild variant="outline" className="h-11 px-4">
          <Link href="/profile"><ArrowLeft aria-hidden="true" /> Back to profile</Link>
        </Button>
      </div>
      <ErrorBanner error={error} />
      <Group title="On this device" hint="Saved in this browser as soon as you choose."><DeviceSettings /></Group>
      <Group title="Emails" hint={`Sent to ${user.email}${user.personalEmail ? ` and ${user.personalEmail}` : ''}. Cancellations and warnings always arrive.`}>
        <Reminder minutes={user.remindMinutes} save={remind} />
      </Group>
      <Group title="Gió’s letters" hint="One a week, on My classes, once you have been to a class."><LetterChoice on={user.letterAi === true} /></Group>
      {shares.length > 0 && (
        <Group title="Shared wins" hint="Anyone with the link can see these. A change shows within 5 minutes; Facebook, X and others may keep an old preview.">
          {shares.map(({ item, ...share }) => <SharedWin key={share.id} share={share} item={item} />)}
        </Group>
      )}
      <Group title="Account"><PersonalAccount personalEmail={user.personalEmail} link={link} unlink={unlink} /></Group>
    </div>
  );
}

function Group({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="my-8">
      <h2 className={hint ? 'mt-0 mb-1' : 'mt-0 mb-3'}>{title}</h2>
      {hint && <p className="text-muted-foreground mt-0 mb-3 text-sm wrap-anywhere">{hint}</p>}
      <div className="bg-card text-card-foreground divide-y rounded-2xl border px-5 shadow-xs *:py-5!">{children}</div>
    </section>
  );
}
