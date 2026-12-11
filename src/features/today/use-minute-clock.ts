import { useEffect, useState } from 'react';
import { msUntilNextMinuteTick } from '@/features/history/session-format';

/**
 * Returns a `nowMs` timestamp that ticks once per minute, aligned to the
 * minute boundary of `startedAt`, and clears its timer on unmount.
 */
export function useMinuteClock(startedAt: string): number {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const scheduleNext = () => {
      const delay = msUntilNextMinuteTick(startedAt, Date.now());
      timeoutId = setTimeout(() => {
        setNowMs(Date.now());
        scheduleNext();
      }, delay);
    };

    scheduleNext();

    return () => {
      if (timeoutId !== null) clearTimeout(timeoutId);
    };
  }, [startedAt]);

  return nowMs;
}
