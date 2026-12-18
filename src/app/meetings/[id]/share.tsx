'use client';
import { Button } from '@/components/ui/button';
import { Check, Copy, Share2 } from 'lucide-react';
import { useEffect, useState } from 'react';

/** Share this class with a friend: the plain class address as a link, a QR code and, where the browser has one, the phone's share sheet. */
export function Share({ meetingId, topic }: { meetingId: string; topic: string }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState('');
  const [qr, setQr] = useState('');
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    if (!open || !url || qr) return;
    // loaded only when the panel is first opened, so the page itself stays light
    void import('qrcode').then((m) => m.toString(url, { type: 'svg', margin: 1, width: 176 })).then(setQr);
  }, [open, url, qr]);

  // the address and the share sheet are read from the browser when the panel opens, not while the page renders on the server
  const toggle = () => {
    if (!open) {
      setUrl(`${location.origin}/meetings/${meetingId}`);
      setCanShare(typeof navigator.share === 'function');
    }
    setOpen(!open);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // no clipboard here (plain http, old browser): the link stays in the box for copying by hand
    }
  };
  const send = () => navigator.share({ title: topic, url }).catch(() => {});

  return (
    <>
      <Button type="button" variant="outline" className="h-10 rounded-full px-6 font-bold" aria-expanded={open} onClick={toggle}>
        <Share2 /> Share
      </Button>
      {open && (
        <div className="bg-muted/40 grid w-full basis-full gap-3 rounded-2xl border p-4 sm:grid-cols-[auto_1fr] sm:items-center">
          {/* a white square behind the code so it scans in dark mode too */}
          <div className="mx-auto size-44 rounded-lg bg-white" role="img" aria-label="QR code for this class">
            {qr && <div className="size-full [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: qr }} />}
          </div>
          <div className="grid gap-2">
            <p className="m-0 font-semibold">Bring a friend from NTU</p>
            <p className="text-muted-foreground m-0 text-sm">They sign in with their NTU Google account, then book a seat of their own.</p>
            <input readOnly value={url} aria-label="Link to this class" className="w-full rounded-md border px-3 py-2 text-sm" onFocus={(e) => e.currentTarget.select()} />
            <div className="row">
              <Button type="button" onClick={copy} className="h-10 px-4">
                {copied ? <Check /> : <Copy />} {copied ? 'Copied' : 'Copy link'}
              </Button>
              {canShare && (
                <Button type="button" variant="outline" onClick={send} className="h-10 px-4">
                  <Share2 /> Share…
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
