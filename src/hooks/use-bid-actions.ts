import { useCallback, useEffect, useRef, useState } from 'react';

import { ApiError, errorMessage, fetchLot, placeAutobid, placeBid, toggleFollow } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { getNextBidAmount } from '@/lib/lot';
import { useLive } from '@/lib/live';
import { useI18n } from '@/lib/i18n';
import { getSavedMaximum, saveMaximum } from '@/lib/storage';
import type { ID, Lot } from '@/lib/types';

export type BidFeedback = { tone: 'success' | 'error'; message: string } | null;

/** What the member has seen and confirmed: the bid placed now (null when already leading) and the maximum. */
export type BidPlan = { now: number | null; max: number };

const isLeader = (lot: Lot | null | undefined, userId: ID | undefined) =>
  !!lot && userId != null && lot.currentBidderId != null && String(lot.currentBidderId) === String(userId);

/**
 * Bidding, same rules as the site. The server alone decides the amount of every bid.
 *  - amount equal to the next bid: a normal bid;
 *  - a higher amount, or a member who already leads: the server's maximum bid, raised one increment at a time.
 * Nothing is shown as placed before the server has answered.
 */
export function useBidActions(lot: Lot | null) {
  const { t } = useI18n();
  const { user } = useAuth();
  const { mergeLot, refreshLot } = useLive();
  const [pending, setPending] = useState<'bid' | 'follow' | null>(null);
  const [feedback, setFeedback] = useState<BidFeedback>(null);
  const [saved, setSaved] = useState<{ max: number; bidCount: number } | null>(null);
  // A second tap must not send a second bid.
  const inFlight = useRef(false);
  const userId = user?.id;
  const lotId = lot?.id;
  const leading = isLeader(lot, userId);

  useEffect(() => {
    let alive = true;
    setSaved(null);
    if (userId == null || lotId == null) return;
    void getSavedMaximum(userId, lotId).then((value) => { if (alive) setSaved(value); });
    return () => { alive = false; };
  }, [userId, lotId]);

  const explain = useCallback((error: unknown) => {
    const code = error instanceof ApiError && error.data && typeof error.data === 'object' ? String((error.data as Record<string, unknown>).code || '') : '';
    if (code === 'NOT_LIVE' || code === 'CLOSED') return t('lot.closedError');
    if (code === 'BAD_MAX') return t('lot.tooLow');
    if (code === 'ALREADY_HIGH') return t('lot.alreadyHighest');
    if (code === 'EMAIL_NOT_VERIFIED') return t('lot.verifyEmail');
    if (code === 'BLACKLISTED') return t('lot.restricted');
    if (error instanceof ApiError && error.isNetworkError) return t('lot.connectionLost');
    return errorMessage(error, (key) => t(key as never));
  }, [t]);

  const submitBid = useCallback(async (plan: BidPlan): Promise<Lot | null> => {
    if (!lot || inFlight.current) return null;
    inFlight.current = true;
    setPending('bid');
    setFeedback(null);
    const normal = plan.now != null && plan.max === plan.now;
    const done = async (fresh: Lot) => {
      mergeLot(fresh);
      if (!normal) {
        const value = { max: plan.max, bidCount: Number(fresh.bidCount || 0) };
        setSaved(value);
        if (userId != null) await saveMaximum(userId, lot.id, value);
      }
      if (isLeader(fresh, userId)) setFeedback({ tone: 'success', message: t(normal ? 'lot.bidSuccess' : 'lot.autoBidSuccess') });
      else setFeedback({ tone: 'error', message: t('lot.outbid') });
      return fresh;
    };
    let before: Lot | null = null;
    try {
      // The price may have moved while the confirmation was open: never bid above what was confirmed.
      before = await fetchLot(lot.id);
      if (getNextBidAmount(before) > plan.max || (normal && isLeader(before, userId))) {
        mergeLot(before);
        setFeedback({ tone: 'error', message: t(isLeader(before, userId) ? 'lot.alreadyHighest' : 'lot.priceMoved') });
        return null;
      }
      return await done(normal ? await placeBid(lot.id) : await placeAutobid(lot.id, plan.max));
    } catch (error) {
      // The answer was lost, not necessarily the bid: look before asking the member to try again.
      const uncertain = error instanceof ApiError && error.isNetworkError && before;
      const fresh = await fetchLot(lot.id).catch(() => null);
      if (fresh) {
        mergeLot(fresh);
        if (uncertain && isLeader(fresh, userId) && !isLeader(before, userId)) return await done(fresh);
      }
      setFeedback({ tone: 'error', message: explain(error) });
      return null;
    } finally {
      inFlight.current = false;
      setPending(null);
    }
  }, [lot, userId, mergeLot, explain, t]);

  const follow = useCallback(async (): Promise<boolean | null> => {
    if (!lot || inFlight.current) return null;
    inFlight.current = true;
    const previous = Boolean(lot.following);
    mergeLot({ ...lot, following: !previous });
    setPending('follow');
    setFeedback(null);
    try {
      const following = await toggleFollow(lot.id);
      mergeLot({ ...lot, following });
      setFeedback({
        tone: 'success',
        message: following ? 'This lot has been added to your watchlist.' : 'This lot has been removed from your watchlist.',
      });
      return following;
    } catch (error) {
      mergeLot({ ...lot, following: previous });
      setFeedback({ tone: 'error', message: errorMessage(error, (key) => t(key as never)) });
      return null;
    } finally {
      inFlight.current = false;
      setPending(null);
    }
  }, [lot, mergeLot]);

  const clearFeedback = useCallback(() => setFeedback(null), []);

  // The member's own maximum, as set in this app. Hidden once the price has passed it or the lot has been reset.
  const maximum = saved && lot && saved.max >= Number(lot.currentBid || 0) && Number(lot.bidCount || 0) >= saved.bidCount && saved.bidCount > 0 ? saved.max : null;

  return { submitBid, leading, maximum, follow, pending, feedback, clearFeedback };
}
