import { Plus } from 'lucide-react';
import { Mark } from './logo';
import { Button } from './ui/button';

const tints = ['bg-primary text-primary-foreground', 'bg-cta text-cta-foreground', 'bg-highlight text-foreground'];

/** Questions and answers as a chat: tap a question and TalkBuddy replies. Opening one closes the others. */
export function Faq({ title, lead, more, items }: { title: string; lead: string; more: string; items: string[][] }) {
  return (
    <div className="grid gap-8 md:grid-cols-[2fr_3fr]">
      <div className="h-fit text-center md:sticky md:top-24 md:text-left">
        <div aria-hidden="true" className="sea-float mb-4 inline-block">
          <Mark className="size-24 drop-shadow-lg" />
        </div>
        <h2 className="m-0 text-3xl">{title}</h2>
        <p className="text-muted-foreground">{lead}</p>
        <Button asChild className="bg-cta text-cta-foreground hover:bg-cta/85 mt-2 h-11 rounded-full px-5 font-bold">
          <a href="#contact">{more}</a>
        </Button>
      </div>
      <div className="grid content-start gap-3">
        {items.map(([question, answer], i) => (
          <details key={question} name="faq" className="group">
            <summary className="bg-card hover:border-primary group-open:border-primary flex cursor-pointer list-none items-center gap-3 rounded-2xl border-2 p-3 font-semibold shadow-sm transition hover:-translate-y-0.5 hover:shadow-md [&::-webkit-details-marker]:hidden">
              <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-2xl rounded-bl-sm text-lg font-extrabold ${tints[i % tints.length]}`}>
                ?
              </span>
              <span className="flex-1">{question}</span>
              <Plus className="text-primary size-5 shrink-0 transition-transform duration-300 group-open:rotate-45" aria-hidden="true" />
            </summary>
            <div className="animate-in fade-in slide-in-from-top-2 mt-2 flex items-start gap-2 pl-6 duration-300">
              <div className="bg-secondary text-secondary-foreground flex-1 rounded-2xl rounded-tr-sm px-4 py-3">{answer}</div>
              <Mark className="mt-1 size-9 shrink-0" />
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}
