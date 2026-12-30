'use client';
import { useT } from '@/components/lang';
import { useState } from 'react';
import { letterAiAction } from '@/app/my-meetings/actions';
import { Choice } from '@/components/share-win';

/** Whether an AI may help write Gió's letters. */
export function LetterChoice({ on }: { on: boolean }) {
  const t = useT();
  const [now, setNow] = useState(on);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const change = async (next: boolean) => {
    setSaving(true);
    const r = await letterAiAction(next).catch(() => ({ error: t('We could not tell if that was saved. Reload this page to see.', 'Chưa rõ thay đổi đã được lưu hay chưa. Hãy tải lại trang để xem.') }));
    setError(r.error ?? '');
    if (!r.error) setNow(next);
    setSaving(false);
  };
  return (
    <div>
      <Choice
        label={t('Let an AI help write them', 'Cho AI giúp viết thư')}
        hint={t('It reads your class topics, your numbers and your tutors’ notes, not your name. Off: Gió writes a simpler letter alone. A change counts from your next letter.', 'AI đọc chủ đề lớp, các con số của bạn và ghi chú của trợ giảng, không đọc tên bạn. Khi tắt: Gió tự viết một lá thư đơn giản hơn. Thay đổi có hiệu lực từ lá thư tiếp theo.')}
        checked={now}
        busy={saving}
        change={change}
      />
      {error && <p role="alert" className="error m-0">{error}</p>}
    </div>
  );
}
