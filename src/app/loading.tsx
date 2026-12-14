import { Mark } from '@/components/logo';

export default function Loading() {
  return (
    <div role="status" className="grid justify-items-center gap-3 py-24">
      <Mark className="size-14 animate-pulse" />
      <span className="text-muted-foreground text-sm">Loading…</span>
    </div>
  );
}
