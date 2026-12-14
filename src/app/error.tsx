'use client';
import { Empty } from '@/components/empty';
import { Button } from '@/components/ui/button';

export default function Error({ retry }: { error: unknown; retry: () => void }) {
  return (
    <Empty title="Something went wrong.">
      <Button onClick={() => retry()}>Try again</Button>
    </Empty>
  );
}
