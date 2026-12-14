import { CircleAlert, CircleCheck } from 'lucide-react';

export function ErrorBanner({ error }: { error?: string }) {
  if (!error) return null;
  return (
    <p role="alert" className="error bg-destructive/10 border-destructive/40 animate-in fade-in slide-in-from-top-2 my-3 flex items-start gap-2 rounded-lg border px-4 py-3">
      <CircleAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      {error}
    </p>
  );
}

export function SuccessBanner({ children }: { children: React.ReactNode }) {
  return (
    <div role="status" className="bg-secondary text-secondary-foreground border-primary/40 animate-in fade-in slide-in-from-top-2 my-3 flex items-start gap-2 rounded-lg border px-4 py-3">
      <CircleCheck className="text-primary mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <p className="m-0">{children}</p>
    </div>
  );
}
