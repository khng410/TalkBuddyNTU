import { cn } from '@/lib/utils';

/** One titled block of a page. */
export function Section({ title, className, children }: { title?: string; className?: string; children: React.ReactNode }) {
  return (
    <section className={cn('bg-card my-4 rounded-2xl border p-5 shadow-sm', className)}>
      {title && <h2 className="mt-0">{title}</h2>}
      {children}
    </section>
  );
}
