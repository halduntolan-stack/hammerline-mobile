import { useCallback, useRef, useState } from 'react';

import { errorMessage, placeAutobid, placeBid, toggleFollow } from '@/lib/api';
import { getNextBidAmount } from '@/lib/lot';
import { useLive } from '@/lib/live';
import { useI18n } from '@/lib/i18n';
import type { Lot } from '@/lib/types';

export type BidFeedback = { tone: 'success' | 'error'; message: string } | null;

/**
 * Teklif / otomatik teklif / takip işlemleri.
 *
 * İYİMSER GÜNCELLEME: Teklif isteği gönderilmeden önce tahmini tutar ve teklif
 * sayısı canlı önbelleğe yazılır; böylece buton ve fiyat anında tepki verir.
 * Sunucu `{ lot }` döndüğünde gerçek değerler önbelleğe yazılır (düzeltme).
 * İstek başarısız olursa önceki lot nesnesi geri yüklenir ve lot tazelenir.
 */
export function useBidActions(lot: Lot | null) {
  const { t } = useI18n();
  const { mergeLot, refreshLot } = useLive();
  const [pending, setPending] = useState<'bid' | 'autobid' | 'follow' | null>(null);
  const [feedback, setFeedback] = useState<BidFeedback>(null);
  // Çift dokunuşta iki teklif isteği gitmesini engelleyen senkron kilit.
  const inFlight = useRef(false);

  const submitBid = useCallback(async (): Promise<Lot | null> => {
    if (!lot || inFlight.current) return null;
    inFlight.current = true;
    const snapshot = lot;
    const estimated = getNextBidAmount(lot);
    const isFirstBid = !lot.bidCount || lot.bidCount <= 0;

    // İyimser tahmin: sunucu sıradaki peyi kendisi hesaplar, bu yalnızca UI içindir.
    mergeLot({
      ...lot,
      currentBid: estimated,
      bidCount: (lot.bidCount ?? 0) + 1,
      bids: [
        {
          amount: estimated,
          at: Date.now(),
          isMine: true,
          bidderName: 'You',
        },
        ...(lot.bids ?? []),
      ],
      status: isFirstBid ? 'open' : lot.status,
    });

    setPending('bid');
    setFeedback(null);
    try {
      const fresh = await placeBid(lot.id);
      mergeLot(fresh);
      setFeedback({ tone: 'success', message: 'Your bid has been placed. You are now the highest bidder.' });
      return fresh;
    } catch (error) {
      mergeLot(snapshot);
      setFeedback({ tone: 'error', message: errorMessage(error, (key) => t(key as never)) });
      void refreshLot(lot.id);
      return null;
    } finally {
      inFlight.current = false;
      setPending(null);
    }
  }, [lot, mergeLot, refreshLot]);

  const submitAutobid = useCallback(
    async (max: number): Promise<Lot | null> => {
      if (!lot || inFlight.current) return null;
      inFlight.current = true;
      const minimum = getNextBidAmount(lot);
      if (!Number.isFinite(max) || max < minimum) {
        inFlight.current = false;
        setFeedback({
          tone: 'error',
          message: `Your auto-bid limit must be at least ${minimum.toLocaleString('en-US')}.`,
        });
        return null;
      }

      setPending('autobid');
      setFeedback(null);
      try {
        const fresh = await placeAutobid(lot.id, Math.round(max));
        mergeLot(fresh);
        setFeedback({
          tone: 'success',
          message: 'Your auto-bid is active. We will bid up to your limit when someone outbids you.',
        });
        return fresh;
      } catch (error) {
        setFeedback({ tone: 'error', message: errorMessage(error, (key) => t(key as never)) });
        return null;
      } finally {
        inFlight.current = false;
        setPending(null);
      }
    },
    [lot, mergeLot],
  );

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

  return { submitBid, submitAutobid, follow, pending, feedback, clearFeedback };
}
