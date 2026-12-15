import { GioPlace } from '@/components/gio-place';

/** The class's name, with Gió's place beside it: flying over her beach by day, asleep under her lighthouse by night. */
export function RoomTitle({ title, tier }: { title: string; tier?: number }) {
  return (
    <div className="room-title">
      <h1 title={title}>{title}</h1>
      <div className="room-sky">
        <GioPlace tier={tier} />
      </div>
    </div>
  );
}
