'use client';
import Link from 'next/link';
import { useState } from 'react';
import { removeAction, showAction } from '@/app/win/actions';
import { Choice } from '@/components/share-win';
import { SubmitButton } from '@/components/submit';
import type { Share } from '@/lib/shares';

/** One link the person made for a win: what it shows about them, and a way to take it down. */
export function SharedWin({ share, item }: { share: Share; item: string }) {
  const [now, setNow] = useState(share);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const show = async (name: boolean, avatar: boolean) => {
    setSaving(true);
    const r = await showAction(share.id, { name, avatar }).catch(() => ({ error: 'That did not reach us. Check your connection and try again.' }));
    setError(r.error ?? '');
    if (!r.error) setNow({ ...now, showName: name, showAvatar: avatar });
    setSaving(false);
  };
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
      <h3 className="m-0 min-w-0 text-base wrap-anywhere"><Link href={`/win/${share.id}`} className="inline-flex min-h-11 items-center">{item}</Link></h3>
      <div className="flex flex-wrap items-center gap-x-6">
        <Choice label="Show my name" checked={now.showName} disabled={saving} change={(on) => show(on, now.showAvatar)} />
        <Choice label="Show my avatar" checked={now.showAvatar} disabled={saving} change={(on) => show(now.showName, on)} />
        <form action={removeAction.bind(null, share.id)} className="m-0"><SubmitButton look="danger" confirm={`Delete the link for ${item}? Anyone who opens it will find nothing.`}>Delete</SubmitButton></form>
      </div>
      {error && <p role="alert" className="error m-0 w-full">{error}</p>}
    </div>
  );
}
