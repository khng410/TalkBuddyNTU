import { getT } from '@/lib/lang-server';
import Link from 'next/link';
import { Empty } from '@/components/empty';

export default async function NotFound() {
  const t = await getT();
  return (
    <Empty title={t('This page is not here.', 'Không tìm thấy trang này.')}>
      <Link href="/">{t('Back to the start', 'Về trang đầu')}</Link>
    </Empty>
  );
}
