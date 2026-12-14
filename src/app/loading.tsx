import { Gull } from '@/components/gull';
import { Wave } from '@/components/ocean-scene';

export default function Loading() {
  return (
    <div role="status" className="grid justify-items-center gap-3 py-24">
      <div aria-hidden="true" className="sea-scene relative h-20 w-40 overflow-hidden [mask-image:linear-gradient(to_right,#0000,#000_25%,#000_75%,#0000)]">
        <div className="sea-float">
          <Gull pose="fly" className="mx-auto size-16" />
        </div>
        <Wave className="sea-wave bottom-0 h-8! [animation-duration:6s]" fill="var(--sea-top)" />
      </div>
      <span className="text-muted-foreground text-sm">Loading…</span>
    </div>
  );
}
