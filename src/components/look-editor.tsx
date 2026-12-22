'use client';
import { useId, useState } from 'react';
import { ItemArt } from '@/components/item-art';
import { smaller } from '@/components/photo-input';
import { SubmitButton } from '@/components/submit';
import { FRAME_STYLES, graphemes, MOVES, parseLook, writeLook, type Design } from '@/lib/look';
import { RARITIES, rarityRange } from '@/lib/rarity';
import { cn } from '@/lib/utils';

export type Upload = (form: FormData) => Promise<{ error?: string; done?: string }>;

const field = 'bg-background text-foreground rounded-md border px-2 py-1.5 text-sm';
const chip = 'cursor-pointer rounded-full border px-3 py-1 text-sm font-semibold capitalize has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2';
const EMOJI = graphemes('🐠🐬🐢🦀🐙🐳🦈🐡🦑🐚🌊⭐🌟✨🔥🌈☄️🎟👑🎩🎓👒🧢🤠🎅🔱⚓🏆💎🎀🌸🍀🦅🦉🐼🦊🐱🐶🐧🦄');
const TEAL = '#3bbfcb';

/** A colour name such as "chocolate" as #rrggbb, which is what a design and the colour box take; teal for what is not a colour. */
function hex(colour: string) {
  if (/^#[0-9a-f]{6}$/i.test(colour) || typeof document === 'undefined') return colour || TEAL;
  const paint = document.createElement('canvas').getContext('2d')!;
  paint.fillStyle = TEAL;
  paint.fillStyle = colour;
  return String(paint.fillStyle);
}

/** Chooses or designs an item's look, with a preview as the shop shows it. The result goes up with the form as `look`. */
export function LookEditor({ type, initial, upload }: { type: string; initial: string; upload: Upload }) {
  // untouched, the look stays exactly the text it was
  const [look, setLook] = useState(initial);
  const saved = parseLook(look);
  const [picture, setPicture] = useState(Boolean(saved?.pic));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const id = useId();
  const frame = type === 'frame';
  const design: Design = saved ?? (frame ? { c: hex(look) } : { e: look });
  const change = (patch: Design) => {
    const next = { ...design, ...patch };
    // an old look may be longer text than a design holds
    if (next.e) next.e = graphemes(next.e).slice(0, 2).join('');
    setLook(writeLook(next));
  };
  const picked = graphemes(design.e ?? '');
  const pick = (emoji: string) =>
    change({ pic: undefined, e: (picked.includes(emoji) ? picked.filter((p) => p !== emoji) : [...picked.slice(0, 1), emoji]).join('') });

  async function choose({ currentTarget: input }: React.ChangeEvent<HTMLInputElement>) {
    const file = input.files?.[0];
    if (!file) return;
    setError('');
    setBusy(true);
    // the form cannot be sent while the picture is still going up (a disabled box would not hold it back)
    input.setCustomValidity('The picture is still uploading: try again in a moment');
    try {
      const form = new FormData();
      form.set('photo', await smaller(file, 512, true));
      const { done, error } = await upload(form);
      if (done) setLook((now) => writeLook({ ...(parseLook(now) ?? {}), e: undefined, c: undefined, pic: done }));
      else setError(error ?? 'The upload did not work');
    } catch {
      setError('The upload did not work: use a JPG, PNG or WebP');
    }
    input.setCustomValidity('');
    input.value = '';
    setBusy(false);
  }

  const colourChoice = (key: 'bg' | 'glow', label: string, start: string) => (
    <span className="flex items-center gap-1.5">
      <label className="m-0 flex items-center gap-1.5">
        <input type="checkbox" checked={Boolean(design[key])} onChange={(e) => change({ [key]: e.target.checked ? start : undefined })} /> {label}
      </label>
      {design[key] && <input type="color" aria-label={`${label} colour`} value={design[key]} onChange={(e) => change({ [key]: e.target.value })} />}
    </span>
  );

  return (
    <fieldset className="m-0 flex w-full basis-full flex-wrap items-start gap-4 rounded-xl border p-3 text-sm">
      <legend className="px-1 font-semibold">Look</legend>
      <input type="hidden" name="look" value={look} />
      <div className="grid justify-items-center gap-1">
        <ItemArt item={{ look, type, rarity: 'normal' }} />
        <span className="text-muted-foreground text-xs">Preview</span>
      </div>
      <div className="grid min-w-0 flex-1 basis-64 gap-2">
        {frame ? (
          <>
            <div role="radiogroup" aria-label="Frame style" className="flex flex-wrap gap-1">
              {FRAME_STYLES.map((s) => (
                <label key={s} className={cn(chip, 'm-0')}>
                  <input type="radio" name={`${id}style`} className="sr-only" checked={(design.s ?? 'solid') === s} onChange={() => change({ s, c2: design.c2 ?? '#ffd166' })} />
                  {s === 'gradient' ? 'two-colour' : s}
                </label>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <label className="m-0 flex items-center gap-1.5">Colour <input type="color" value={design.c ?? TEAL} onChange={(e) => change({ c: e.target.value })} /></label>
              {design.s === 'gradient' && <label className="m-0 flex items-center gap-1.5">and <input type="color" value={design.c2} onChange={(e) => change({ c2: e.target.value })} /></label>}
            </div>
          </>
        ) : (
          <>
            <div role="radiogroup" aria-label="Look from" className="flex gap-1">
              {([[false, 'Emoji'], [true, 'Picture']] as const).map(([on, label]) => (
                <label key={label} className={cn(chip, 'm-0')}>
                  <input type="radio" name={`${id}from`} className="sr-only" disabled={busy} checked={picture === on} onChange={() => setPicture(on)} />
                  {label}
                </label>
              ))}
            </div>
            {picture ? (
              <div>
                <input type="file" accept="image/jpeg,image/png,image/webp" aria-label="Choose a picture" aria-disabled={busy} onClick={(e) => busy && e.preventDefault()} onChange={choose} className="max-w-full text-sm aria-disabled:opacity-60" />
                {busy && <p role="status" className="m-0 mt-1 font-semibold">Uploading…</p>}
                <p className="text-muted-foreground m-0 mt-1 text-xs">JPG, PNG or WebP. A PNG with a clear background looks best.</p>
              </div>
            ) : (
              <>
                <div className="flex max-h-28 flex-wrap gap-0.5 overflow-y-auto">
                  {EMOJI.map((emoji) => (
                    <button key={emoji} type="button" aria-pressed={picked.includes(emoji)} onClick={() => pick(emoji)} className={cn('size-9 cursor-pointer rounded-md text-xl', picked.includes(emoji) ? 'bg-primary/25 ring-primary ring-2 ring-inset' : 'hover:bg-secondary')}>
                      {emoji}
                    </button>
                  ))}
                </div>
                <label className="m-0 flex flex-wrap items-center gap-1.5">
                  Or type one or two
                  <input value={design.e ?? ''} onChange={(e) => change({ pic: undefined, e: graphemes(e.target.value).slice(0, 2).join('') })} className={cn(field, 'm-0 w-24')} />
                </label>
              </>
            )}
            {(design.e || design.pic) && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                {colourChoice('bg', 'Background', '#bfe9ee')}
                {colourChoice('glow', 'Glow', '#ffb627')}
                <label className="m-0 flex items-center gap-1.5">
                  Motion
                  <select value={design.move ?? ''} onChange={(e) => change({ move: MOVES.find((m) => m === e.target.value) })} className={field}>
                    <option value="">none</option>
                    {MOVES.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                </label>
              </div>
            )}
          </>
        )}
        {error && <p role="alert" className="text-destructive m-0 font-semibold">{error}</p>}
      </div>
    </fieldset>
  );
}

/** The "Add an item" form. */
export function AddItem({ add, upload, types }: { add: (form: FormData) => void | Promise<void>; upload: Upload; types: readonly string[] }) {
  const [type, setType] = useState(types[0]);
  return (
    <form action={add}>
      <label>Shop <select name="shop"><option value="student">Student</option><option value="tutor">Tutor</option></select></label>
      <label>Kind <select name="type" value={type} onChange={(e) => setType(e.target.value)}>{types.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></label>
      <label>Name <input name="name" maxLength={60} required /></label>
      <label>Rarity (picks the price) <select name="rarity">{RARITIES.map((r) => <option key={r} value={r}>{r} ({rarityRange(r)})</option>)}</select></label>
      {/* a frame starts with a colour, everything else empty */}
      <LookEditor key={type} type={type} initial={type === 'frame' ? TEAL : ''} upload={upload} />
      <SubmitButton>Add</SubmitButton>
    </form>
  );
}
