import { getT } from '@/lib/lang-server';
import { SubmitButton } from '@/components/submit';
import { REMIND_MINUTES } from '@/lib/reminders';

export async function Reminder({ minutes, save }: { minutes: number | null; save: (form: FormData) => void | Promise<void> }) {
  const t = await getT();
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 sm:flex-nowrap">
      <div className="max-w-prose min-w-0">
        <label htmlFor="minutes" className="text-base font-semibold">{t('Class reminder', 'Nhắc lịch học')}</label>
        <p className="text-muted-foreground m-0 text-sm">{t('For classes you booked or teach. If you book later than this, it comes 10 minutes before.', 'Cho các lớp bạn đã đặt chỗ hoặc dạy. Nếu bạn đặt chỗ muộn hơn mốc này, email sẽ đến trước giờ học 10 phút.')}</p>
      </div>
      <form action={save} className="m-0 flex shrink-0 flex-wrap items-center gap-2">
        {/* a new key after saving: the form would otherwise go back to the choice it was drawn with */}
        <select id="minutes" name="minutes" key={String(minutes)} defaultValue={minutes ?? 'off'}>
          <option value="off">{t('Off', 'Tắt')}</option>
          {REMIND_MINUTES.map((m) => <option key={m} value={m}>{t(`${m} minutes before`, `Trước ${m} phút`)}</option>)}
        </select>
        <SubmitButton>{t('Save', 'Lưu')}</SubmitButton>
      </form>
    </div>
  );
}
