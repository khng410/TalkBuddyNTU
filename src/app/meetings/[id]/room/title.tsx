import { Island } from '@/components/island';
import { NightCamp } from '@/components/night-camp';
import { Wave } from '@/components/ocean-scene';
import { TapGull } from '@/components/tap-gull';

/** The class's name, with Gió's place beside it: flying over her beach by day, asleep under her lighthouse by night. */
export function RoomTitle({ title }: { title: string }) {
  return (
    <div className="room-title">
      <h1 title={title}>{title}</h1>
      <div className="room-sky">
        <div className="absolute inset-0 dark:hidden">
          <div className="absolute inset-x-0 bottom-0 h-6 overflow-hidden" aria-hidden="true">
            <Wave className="sea-wave bottom-0 h-5! opacity-60 [animation-duration:11s]" fill="var(--sea-water)" />
            <Wave className="sea-wave -bottom-1 h-3.5! opacity-80 [animation-direction:reverse] [animation-duration:7s]" fill="var(--sea-water)" />
          </div>
          <Island className="h-16 w-full max-w-52" />
          <TapGull className="size-12" />
        </div>
        <div className="absolute inset-0 hidden dark:block">
          <NightCamp />
        </div>
      </div>
    </div>
  );
}
