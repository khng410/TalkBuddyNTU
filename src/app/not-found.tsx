import Link from 'next/link';
import { Empty } from '@/components/empty';

export default function NotFound() {
  return (
    <Empty title="This page is not here.">
      <Link href="/">Back to the start</Link>
    </Empty>
  );
}
