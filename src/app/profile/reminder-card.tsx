import { SubmitButton } from '@/components/submit';

export function ReminderCard({ on, save }: { on: boolean; save: (form: FormData) => void | Promise<void> }) {
  return (
    <section className="bg-card text-card-foreground my-6 rounded-2xl border p-5 shadow-md">
      <h2 className="mt-0">Class reminders</h2>
      <form action={save} className="m-0 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 font-semibold">
          <input type="checkbox" name="remind" defaultChecked={on} /> Email me 10 minutes before my classes
        </label>
        <SubmitButton>Save</SubmitButton>
      </form>
    </section>
  );
}
