'use client';
import { useT } from '@/components/lang';
import Link from 'next/link';
import { useState } from 'react';
import { removeAction, showAction } from '@/app/win/actions';
import { Choice, photoWarning } from '@/components/share-win';
import { SubmitButton } from '@/components/submit';
import type { Share } from '@/lib/shares';

/** One link the person made for a win: what it shows about them, and a way to take it down. */
export function SharedWin({ share, item }: { share: Share; item: string }) {
  const t = useT();
  const [now, setNow] = useState(share);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const show = async (name: boolean, avatar: boolean) => {
    setSaving(true);
    const r = await showAction(share.id, { name, avatar }).catch(() => ({ error: t('We could not tell if that was saved. Reload this page to see.', 'Chưa rõ thay đổi đã được lưu hay chưa. Hãy tải lại trang để xem.') }));
    setError(r.error ?? '');
    if (!r.error) setNow({ ...now, showName: name, showAvatar: avatar });
    setSaving(false);
  };
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-4">
        <h3 className="m-0 min-w-0 text-base wrap-anywhere"><Link href={`/win/${share.id}`} className="inline-flex min-h-11 items-center">{item}</Link></h3>
        <form action={removeAction.bind(null, share.id)} className="m-0 shrink-0"><SubmitButton look="danger" confirm={t(`Delete the link for ${item}? Anyone who opens it will find nothing.`, `Xóa liên kết của ${item}? Người mở liên kết sẽ không thấy gì nữa.`)}>{t('Delete', 'Xóa')}</SubmitButton></form>
      </div>
      <Choice label={t('Show my name', 'Hiện tên của tôi')} checked={now.showName} busy={saving} change={(on) => show(on, now.showAvatar)} />
      <Choice label={t('Show my avatar', 'Hiện ảnh đại diện của tôi')} hint={photoWarning(t)} checked={now.showAvatar} busy={saving} change={(on) => show(now.showName, on)} />
      {error && <p role="alert" className="error m-0">{error}</p>}
    </div>
  );
}
