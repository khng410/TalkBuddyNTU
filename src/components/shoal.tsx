import { Fish } from 'lucide-react';
import { MOST_PEOPLE, shoalWords } from '@/lib/request-rules';

/** One fish for each person waiting. The first three places are drawn as fish too, because three make a class. */
export function Shoal({ people }: { people: number }) {
  return (
    <div>
      <div aria-hidden="true" className="flex h-9 items-center gap-1.5">
        {Array.from({ length: MOST_PEOPLE }, (_, i) =>
          i < people ? (
            <Fish key={i} className="text-primary fill-highlight motion-safe:animate-in slide-in-from-left-6 fade-in size-7 duration-700" style={{ animationDelay: `${i * 90}ms`, animationFillMode: 'backwards' }} />
          ) : i < 3 ? (
            <Fish key={i} className="text-muted-foreground size-7 opacity-50 [stroke-dasharray:2.5_2.5]" />
          ) : (
            <span key={i} className="bg-muted-foreground/40 mx-1 size-1.5 rounded-full" />
          ),
        )}
      </div>
      <p className="m-0 mt-1 text-sm font-semibold">{shoalWords(people)}</p>
    </div>
  );
}
