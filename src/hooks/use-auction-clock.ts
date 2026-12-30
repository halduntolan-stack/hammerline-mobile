import type { Countdown } from '@/lib/format';

import { useCountdown } from './use-countdown';

function toMs(value?: string | number | null): number | null {
  if (value == null || value === '') return null;
  const ms = typeof value === 'number' ? value : Number(value) || new Date(value).getTime();
  return Number.isFinite(ms) && ms > 0 ? ms : null;
}

/**
 * The clock to show for an auction or one of its lots.
 * Before bidding opens it counts down to the opening ("Opens in"); from that moment on, to the close ("Time left").
 * `known` is false when a sale has not opened yet and its opening time is not known: show no clock then,
 * because time to the close would read as if bidding were already open.
 */
export function useAuctionClock(
  status?: string,
  startsAt?: string | number | null,
  closesAt?: string | number | null,
): { labelKey: 'common.opensIn' | 'common.timeLeft'; countdown: Countdown; known: boolean } {
  const starts = status === 'upcoming' ? toMs(startsAt) : null;
  const closes = toMs(closesAt);
  const toOpening = useCountdown(starts);
  const toClose = useCountdown(closes);
  if (starts && !toOpening.ended) return { labelKey: 'common.opensIn', countdown: toOpening, known: true };
  return { labelKey: 'common.timeLeft', countdown: toClose, known: Boolean(closes) && !(status === 'upcoming' && !starts) };
}
