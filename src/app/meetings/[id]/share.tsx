'use client';
import { useT } from '@/components/lang';
import { Button } from '@/components/ui/button';
import { Check, Copy, Share2 } from 'lucide-react';
import { useEffect, useState } from 'react';

/** Share a class or a request with a friend: its plain address as a link, a QR code and, where the browser has one, the phone's share sheet. */
export function Share({ path, title, what, note }: { path: string; title: string; what: 'class' | 'request'; note: string }) {
  const t = useT();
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
      setUrl(location.origin + path);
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
  const send = () => navigator.share({ title, url }).catch(() => {});

  return (
    <>
      <Button type="button" variant="outline" className="h-10 rounded-full px-6 font-bold" aria-expanded={open} onClick={toggle}>
        <Share2 /> {t('Share', 'Chia sẻ')}
      </Button>
      {open && (
        <div className="bg-muted/40 grid w-full basis-full gap-3 rounded-2xl border p-4 sm:grid-cols-[auto_1fr] sm:items-center">
          {/* a white square behind the code so it scans in dark mode too */}
          <div className="mx-auto size-44 rounded-lg bg-white" role="img" aria-label={t(`QR code for this ${what}`, `Mã QR của ${what === 'class' ? 'lớp học' : 'yêu cầu'} này`)}>
            {qr && <div className="size-full [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: qr }} />}
          </div>
          <div className="grid gap-2">
            <p className="m-0 font-semibold">{t('Bring a friend from NTU', 'Rủ bạn ở NTU cùng tham gia')}</p>
            <p className="text-muted-foreground m-0 text-sm">{note}</p>
            <input readOnly value={url} aria-label={t(`Link to this ${what}`, `Liên kết đến ${what === 'class' ? 'lớp học' : 'yêu cầu'} này`)} className="w-full rounded-md border px-3 py-2 text-sm" onFocus={(e) => e.currentTarget.select()} />
            <div className="row">
              <Button type="button" onClick={copy} className="h-10 px-4">
                {copied ? <Check /> : <Copy />} {copied ? t('Copied', 'Đã sao chép') : t('Copy link', 'Sao chép liên kết')}
              </Button>
              {canShare && (
                <Button type="button" variant="outline" onClick={send} className="h-10 px-4">
                  <Share2 /> {t('Share…', 'Chia sẻ…')}
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
