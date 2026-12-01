import { useEffect, useState } from 'react';

import { computeCountdown, type Countdown } from '@/lib/format';

/**
 * Hedef zamana (ms epoch) kalan süreyi saniyede bir güncelleyen sayaç.
 * Süre bittiğinde interval kendini durdurur.
 */
export function useCountdown(targetMs?: number | string | null): Countdown {
  const target = targetMs == null ? null : Number(targetMs);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!target) return;
    if (Date.now() >= target) {
      setNow(Date.now());
      return;
    }
    const timer = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= target) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [target]);

  return computeCountdown(target, now);
}
