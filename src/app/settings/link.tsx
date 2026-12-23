import { SubmitButton } from '@/components/submit';

type Go = () => void | Promise<void>;

export function PersonalAccount({ personalEmail, link, unlink }: { personalEmail: string | null; link: Go; unlink: Go }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 sm:flex-nowrap">
      <div className="max-w-prose min-w-0">
        <h3 className="m-0 text-base">Keep my account after graduation</h3>
        {personalEmail && <p className="m-0 font-semibold wrap-anywhere">{personalEmail}</p>}
        <p className="text-muted-foreground m-0 text-sm">
          {personalEmail ? 'Without it you cannot sign in once NTU closes your account.' : 'Link a personal Google account and sign in with it once NTU closes yours.'}
        </p>
      </div>
      {personalEmail ? (
        <form action={unlink} className="m-0 shrink-0"><SubmitButton look="danger">Remove</SubmitButton></form>
      ) : (
        <form action={link} className="m-0 shrink-0"><SubmitButton>Link a personal Google account</SubmitButton></form>
      )}
    </div>
  );
}
