import { useT } from '@/components/lang';
import { Button } from '@/components/ui/button';

/** One of the switches over the card beside the video. */
export function RoomTab({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <Button variant={on ? 'default' : 'ghost'} className="h-11 min-w-0 flex-1 gap-1.5 rounded-lg px-2 font-bold" aria-pressed={on} onClick={onClick}>
      {children}
    </Button>
  );
}

export const NewMessages = () => <span className="bg-cta size-2.5 rounded-full" role="img" aria-label={useT()('new messages', 'tin nhắn mới')} />;
