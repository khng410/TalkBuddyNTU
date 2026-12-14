import { Gull } from './gull';

/** A list with nothing in it yet: say so kindly and offer the next step. */
export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="bg-card my-4 grid justify-items-center gap-2 rounded-xl border border-dashed px-4 py-10 text-center">
      <Gull pose="wait" className="size-20 animate-bounce [animation-iteration-count:2]" />
      <p className="m-0 font-semibold">{title}</p>
      {children && <div className="text-muted-foreground text-sm">{children}</div>}
    </div>
  );
}
