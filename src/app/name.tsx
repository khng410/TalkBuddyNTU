import type { Look } from '@/lib/shop';

/** A person's name with whatever they wear from the shop. */
export function Name({ name, look }: { name: string; look?: Look }) {
  return (
    <span style={look?.frame ? { border: `2px solid ${look.frame}`, borderRadius: 6, padding: '0 0.3rem' } : undefined}>
      {look?.avatar && `${look.avatar} `}
      {name}
      {look?.badge && ` ${look.badge}`}
    </span>
  );
}
