import { SubmitButton } from '@/components/submit';

type Go = () => void | Promise<void>;

export function LinkCard({ personalEmail, link, unlink }: { personalEmail: string | null; link: Go; unlink: Go }) {
  return (
    <section className="bg-card text-card-foreground my-6 rounded-2xl border p-5 shadow-md">
      <h2 className="mt-0">Keep my account after graduation</h2>
      {personalEmail ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="m-0 font-semibold wrap-anywhere">{personalEmail}</p>
          <form action={unlink} className="m-0"><SubmitButton look="danger">Remove</SubmitButton></form>
          <p className="m-0">Without it you cannot sign in once NTU closes your account.</p>
        </div>
      ) : (
        <form action={link} className="m-0"><SubmitButton>Link a personal Google account</SubmitButton></form>
      )}
    </section>
  );
}
