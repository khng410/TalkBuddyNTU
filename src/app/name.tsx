import type { Look } from '@/lib/shop';

/** A person's name with whatever they wear from the shop. */
export function Name({ name, look }: { name: string; look?: Look }) {
  return (
    <span style={look?.frame ? { border: `2px solid ${look.frame}`, borderRadius: 6, padding: '0 0.3rem' } : undefined}>
      {look?.hat && `${look.hat} `}
      {look?.photo ? (
        // eslint-disable-next-line @next/next/no-img-element -- a 160 px picture of our own, nothing for next/image to resize
        <img src={look.photo} alt="" className="mr-1 inline-block size-[1.4em] rounded-full object-cover align-text-bottom" />
      ) : (
        look?.avatar && `${look.avatar} `
      )}
      {name}
      {look?.badge && ` ${look.badge}`}
      {look?.alumni && <span className="ml-1.5 rounded-full border px-2 align-middle text-xs font-bold">Alumni</span>}
    </span>
  );
}
