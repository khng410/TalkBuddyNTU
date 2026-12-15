import { ChevronDown } from 'lucide-react';
import { Section } from './section';

/** A card that opens and closes, with one line to say what is inside while it is shut. */
export function Fold({ title, hint, open, className, children }: { title: string; hint?: string; open?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <Section className={className}>
      <details open={open} className="group">
        <summary className="focus-visible:ring-ring/50 flex cursor-pointer list-none items-center gap-3 rounded-lg outline-none focus-visible:ring-3 [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 flex-1">
            <span className="block text-xl font-bold">{title}</span>
            {hint && <span className="text-muted-foreground block truncate text-sm font-normal group-open:hidden">{hint}</span>}
          </span>
          <span className="bg-secondary text-secondary-foreground grid size-8 shrink-0 place-items-center rounded-full">
            <ChevronDown aria-hidden="true" className="size-5 transition-transform duration-300 group-open:rotate-180" />
          </span>
        </summary>
        <div className="mt-4">{children}</div>
      </details>
    </Section>
  );
}
