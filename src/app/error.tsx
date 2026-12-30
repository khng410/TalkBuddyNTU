'use client';
import { useT } from '@/components/lang';
import { Empty } from '@/components/empty';
import { Button } from '@/components/ui/button';

export default function Error({ retry }: { error: unknown; retry: () => void }) {
  const t = useT();
  return (
    <Empty title={t('Something went wrong.', 'Đã có lỗi xảy ra.')}>
      <Button onClick={() => retry()}>{t('Try again', 'Thử lại')}</Button>
    </Empty>
  );
}
