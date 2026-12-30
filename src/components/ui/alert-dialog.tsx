'use client';
import { useT } from '@/components/lang';
import { Button } from '@/components/ui/button';
import { AlertDialog as Primitive } from 'radix-ui';

/** The app's own "are you sure?" box. Escape, a click outside and Cancel close it without acting. */
export function ConfirmDialog({ open, onOpenChange, title, confirmLabel, onConfirm, note, variant = 'destructive' }: { open: boolean; onOpenChange: (open: boolean) => void; title: string; confirmLabel: string; onConfirm: () => void; /** what it means, shown under the question */ note?: string; variant?: 'destructive' | 'default' }) {
  const t = useT();
  return (
    <Primitive.Root open={open} onOpenChange={onOpenChange}>
      <Primitive.Portal>
        <Primitive.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Primitive.Content className="bg-card fixed top-1/2 left-1/2 z-50 grid w-[min(24rem,90vw)] -translate-x-1/2 -translate-y-1/2 gap-4 rounded-2xl border p-5 shadow-xl">
          <Primitive.Title className="m-0 text-lg font-bold">{title}</Primitive.Title>
          <Primitive.Description className={note ? 'm-0 text-sm' : 'sr-only'}>{note ?? t(`Choose ${confirmLabel} to go on, or Cancel to stay.`, `Chọn ${confirmLabel} để tiếp tục, hoặc Hủy để ở lại.`)}</Primitive.Description>
          <div className="flex justify-end gap-2">
            <Primitive.Cancel asChild>
              <Button variant="outline">{t('Cancel', 'Hủy')}</Button>
            </Primitive.Cancel>
            <Primitive.Action asChild>
              <Button variant={variant} onClick={onConfirm}>{confirmLabel}</Button>
            </Primitive.Action>
          </div>
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}
