'use client';
import { useT } from '@/components/lang';
import { Gull } from '@/components/gull';
import { Wave } from '@/components/ocean-scene';

export default function Loading() {
  const t = useT();
  return (
    <div role="status" className="grid justify-items-center gap-3 py-24">
      <div aria-hidden="true" className="relative h-24 w-40">
        <div className="sea-float pt-3">
          <Gull pose="fly" className="mx-auto size-16" />
        </div>
        {/* two pale waves fading out at the edges: a patch of water, the same day and night */}
        <div className="absolute inset-x-0 bottom-0 h-6 overflow-hidden [mask-image:radial-gradient(ellipse_50%_100%_at_50%_40%,#000_50%,#0000)]">
          <Wave className="sea-wave bottom-0 h-6! opacity-60 [animation-duration:6s]" fill="#7fd1d8" />
          <Wave className="sea-wave -bottom-1.5 h-5! [animation-direction:reverse] [animation-duration:5s]" fill="#bfeaf2" />
        </div>
      </div>
      <span className="text-muted-foreground text-sm">{t('Loading…', 'Đang tải…')}</span>
    </div>
  );
}
