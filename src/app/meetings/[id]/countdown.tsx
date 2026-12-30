'use client';
import { useT } from '@/components/lang';
import { useEffect, useState } from 'react';

export function Countdown({ until }: { until: string }) {
  const t = useT();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const left = now === null ? null : Math.max(0, Math.round((Date.parse(until) - now) / 1000));
  return <strong>{left === null ? t('10 minutes', '10 phút') : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`}</strong>;
}
