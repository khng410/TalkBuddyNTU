'use client';
import { Check, Copy, Download, LoaderCircle, Share2, X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { useEffect, useState } from 'react';
import { shareAction, showAction } from '@/app/win/actions';
import type { Share, Win } from '@/lib/shares';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';

const POST: Record<Win, string> = { wheel: 'on the lucky wheel', challenge: 'for 7 daily challenges', streak: 'for 30 days in a row' };
const LOST = 'That did not reach us. Check your connection and try again.';

/** Always said: the avatar is read when the page is opened, so a photo put on later shows too. */
export const PHOTO = 'If you use your own photo, now or later, it becomes public.';

/** A Share button for a big win, and its dialog: the picture, what it says about the person, and where to send it. `look` carries the print's colours over from a print page. */
export function ShareWin({ itemId, name, win, look, className }: { itemId: string; name: string; win: Win; look?: string; className?: string }) {
  return (
    <Dialog.Root>
      <Dialog.Trigger data-slot="button" className={cn('inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border-2 border-current px-5 font-bold', className)}>
        <Share2 aria-hidden="true" className="size-4" /> Share
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60" />
        <Dialog.Content
          aria-describedby={undefined}
          className={cn('bg-card text-card-foreground animate-in fade-in motion-reduce:animate-none fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-50 max-h-[calc(100svh-1.5rem)] overflow-y-auto rounded-2xl shadow-2xl outline-none sm:inset-x-0 sm:top-1/2 sm:bottom-auto sm:mx-auto sm:w-[26rem] sm:-translate-y-1/2', look)}
        >
          <div className="flex items-center justify-between gap-3 pt-3 pr-3 pl-5">
            <Dialog.Title className="m-0 text-xl font-extrabold wrap-anywhere">Share {name}</Dialog.Title>
            <Dialog.Close data-slot="button" aria-label="Close" className="hover:bg-muted grid size-11 shrink-0 cursor-pointer place-items-center rounded-full">
              <X aria-hidden="true" className="size-5" />
            </Dialog.Close>
          </div>
          <Panel itemId={itemId} name={name} win={win} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Panel({ itemId, name, win }: { itemId: string; name: string; win: Win }) {
  const [share, setShare] = useState<Share>();
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [byHand, setByHand] = useState(false);
  // the picture is fetched before anyone taps: a phone refuses to share what arrives long after the tap
  const [picture, setPicture] = useState<{ of: string; file: File; src: string }>();

  useEffect(() => {
    let here = true;
    shareAction(itemId).then(
      (r) => {
        if (!here) return;
        if ('error' in r) return setError(r.error);
        setShare(r.share);
      },
      () => here && setError(LOST),
    );
    return () => { here = false; };
  }, [itemId]);

  // the choices are in the address, so Facebook and X make a new preview when they change
  const state = share && `${+share.showName}${+share.showAvatar}`;
  const at = share && `/win/${share.id}/picture?shape=tall&v=${state}`;
  useEffect(() => {
    if (!at) return;
    const stop = new AbortController();
    let src = '';
    fetch(at, { signal: stop.signal })
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error('no picture'))))
      .then((blob) => {
        if (stop.signal.aborted) return;
        src = URL.createObjectURL(blob);
        setPicture({ of: at, file: new File([blob], 'talkbuddyntu-win.png', { type: 'image/png' }), src });
      })
      .catch(() => stop.signal.aborted || setError('The picture could not be made. The link still works.'));
    return () => {
      stop.abort();
      URL.revokeObjectURL(src);
    };
  }, [at]);

  const show = async (name: boolean, avatar: boolean) => {
    setSaving(true);
    setError('');
    try {
      const r = await showAction(share!.id, { name, avatar });
      if (r.error) setError(r.error);
      else setShare({ ...share!, showName: name, showAvatar: avatar });
    } catch {
      // it may have been saved all the same, so ask how it stands before showing a switch as off
      const now = await shareAction(itemId).catch(() => null);
      if (now && 'share' in now) {
        setShare(now.share);
        if (now.share.showName !== name || now.share.showAvatar !== avatar) setError(LOST);
      } else {
        setShare(undefined);
        setError('We could not tell if that was saved. Close this and open it again to see.');
      }
    }
    setSaving(false);
  };

  const ready = !saving && picture?.of === at ? picture : undefined;
  const url = share ? `${location.origin}/win/${share.id}?v=${state}` : '';
  const files = ready && [ready.file];
  const canSend = !!files && typeof navigator.canShare === 'function' && navigator.canShare({ files });
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setByHand(true); // no clipboard here: show the link to copy by hand
    }
  };
  const words = `I won ${name} ${POST[win]} at TalkBuddyNTU!`;
  const link = 'h-11 text-base';

  return (
    <div className="grid gap-3 p-5 pt-2">
      <div className="bg-muted relative mx-auto grid aspect-[4/5] w-52 place-items-center overflow-hidden rounded-xl" aria-busy={!ready && !error}>
        {/* the old picture goes at once when a choice changes, so what is on view is what is sent */}
        {/* eslint-disable-next-line @next/next/no-img-element -- a picture held in memory */}
        {ready ? <img src={ready.src} alt={`${share!.showName ? 'Your name' : 'An NTU student'} won ${name}`} className="size-full" /> : !error && <LoaderCircle aria-label="Making the picture" className="size-7 animate-spin" />}
      </div>
      <p role="status" className={error ? 'error m-0' : 'sr-only'}>{error || (copied ? 'Link copied' : '')}</p>
      {share && (
        <>
          <div className="grid">
            <Choice label="Show my name" checked={share.showName} busy={saving} change={(on) => show(on, share.showAvatar)} />
            <Choice label="Show my avatar" hint={PHOTO} checked={share.showAvatar} busy={saving} change={(on) => show(share.showName, on)} />
          </div>
          {canSend && (
            // only the picture: with words beside it, some apps take the words and drop the picture
            <Button type="button" className="h-12 rounded-full text-base font-bold" onClick={() => navigator.share({ files }).catch(() => {})}>
              <Share2 aria-hidden="true" /> Share to an app
            </Button>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Button asChild variant="outline" className={link}><a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer">Facebook</a></Button>
            <Button asChild variant="outline" className={link}><a href={`https://x.com/intent/tweet?text=${encodeURIComponent(words)}&url=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer">X</a></Button>
            <Button type="button" variant="outline" className={link} onClick={copy}>{copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />} {copied ? 'Copied' : 'Copy link'}</Button>
            {ready ? (
              <Button asChild variant="outline" className={link}><a href={ready.src} download={ready.file.name}><Download aria-hidden="true" /> Save picture</a></Button>
            ) : (
              <Button type="button" variant="outline" className={link} disabled><Download aria-hidden="true" /> Save picture</Button>
            )}
          </div>
          {byHand && <input readOnly value={url} aria-label="Link to this win" className="w-full rounded-md border px-3 py-2 text-sm" onFocus={(e) => e.currentTarget.select()} />}
          <p className="text-muted-foreground m-0 text-sm">For Instagram, share or save the picture. Anyone with the link can see this page. Change or delete it in Settings; apps may keep an old preview, and a posted picture stays.</p>
        </>
      )}
    </div>
  );
}

/** `busy` ignores the switch without disabling it, which would throw keyboard users out of the list. */
export function Choice({ label, hint, checked, busy, change }: { label: string; hint?: string; checked: boolean; busy?: boolean; change: (on: boolean) => void }) {
  return (
    <label className="min-h-11 cursor-pointer justify-between gap-4!">
      <span className="text-base font-semibold">{label}{hint && <span className="text-muted-foreground block text-sm font-normal">{hint}</span>}</span>
      <input type="checkbox" className="size-5! shrink-0" checked={checked} aria-disabled={busy} onChange={(e) => !busy && change(e.target.checked)} />
    </label>
  );
}
