import type { Lot } from './types';

/** Pazarlık basamakları — sunucu `nextIncrement` göndermediğinde tahmin için. */
const NICE_STEPS = [
  100, 200, 250, 500, 1000, 2000, 2500, 5000, 10_000, 20_000, 25_000, 50_000, 100_000, 250_000,
  500_000, 1_000_000,
];

export function getLotImage(lot: Lot): string | undefined {
  const images = lot.images ?? [];
  return images[0] ?? lot.img ?? undefined;
}

export function getLotArtistName(lot: Lot): string {
  const artist = lot.artist;
  if (!artist) return '';
  if (typeof artist === 'string') return artist;
  return artist.name ?? '';
}

/** Sunucunun gönderdiği artış yoksa fiyata göre makul bir basamak önerir. */
export function getBidIncrement(lot: Lot): number {
  const explicit = lot.nextIncrement ?? 0;
  if (explicit > 0) return explicit;
  const base = lot.currentBid ?? lot.startPrice ?? 0;
  if (base <= 0) return 100;
  const raw = base * 0.08;
  return NICE_STEPS.find((step) => step >= raw) ?? 100_000;
}

/**
 * Teklif butonunda gösterilecek tahmini tutar.
 * NOT: Nihai tutarı sunucu hesaplar; bu yalnızca kullanıcıya gösterilen tahmindir.
 */
export function getNextBidAmount(lot: Lot): number {
  const current = lot.currentBid ?? 0;
  const start = lot.startPrice ?? 0;
  const noBids = !lot.bidCount || lot.bidCount <= 0;
  if (noBids) {
    // Henüz teklif yoksa açılış fiyatı geçerlidir (sunucu teklifi bunun üzerinden kurar).
    return current > 0 ? current : start;
  }
  return current + getBidIncrement(lot);
}

export type PriceKind = 'opening' | 'current' | 'sold' | 'unsold' | 'none';

export function getPriceInfo(lot: Lot): { kind: PriceKind; label: string; amount?: number } {
  const status = lot.status ?? '';
  if (status === 'sold') {
    return { kind: 'sold', label: 'Sold', amount: lot.hammer ?? lot.currentBid };
  }
  if (status === 'unsold') {
    return { kind: 'unsold', label: 'Unsold', amount: lot.currentBid ?? lot.startPrice };
  }
  if (status === 'closed') {
    return { kind: 'unsold', label: 'Closed', amount: lot.currentBid ?? lot.startPrice };
  }
  const noBids = !lot.bidCount || lot.bidCount <= 0;
  if (noBids) {
    const amount = lot.startPrice ?? lot.currentBid;
    if (!amount) return { kind: 'none', label: 'Opening price' };
    return { kind: 'opening', label: lot.showOpeningPrice ? 'Opening price' : 'Starting bid', amount };
  }
  return { kind: 'current', label: 'Current bid', amount: lot.currentBid };
}

export function getLotStatusLabel(lot: Lot): { label: string; live: boolean } {
  const status = (lot.status ?? '').toLowerCase();
  if (status === 'sold') return { label: 'Sold', live: false };
  if (status === 'unsold') return { label: 'Unsold', live: false };
  if (status === 'closed') return { label: 'Closed', live: false };
  if (status === 'upcoming') return { label: 'Upcoming', live: false };
  return { label: 'Live', live: true };
}

/**
 * Lot artık teklif kabul ediyor mu?
 *
 * Kaynak-of-truth SUNUCUDUR: `status === 'open'` ise teklif kabul edilir.
 * `endsAt` yalnızca geri sayım/görüntüleme içindir; istemci saati sunucudan
 * kayabileceği veya müzayede canlı yayında uzatılabildiği için istemci
 * tarafında süre bitimine göre teklif kilitlemiyoruz. Sunucu kapanışı
 * `lot-closed` SSE olayı ile bildirir.
 */
export function isBiddingOpen(lot: Lot): boolean {
  const status = (lot.status ?? 'open').toLowerCase();
  return status === 'open' || status === 'live';
}

export function sortBids<T extends { amount?: number; price?: number; at?: string | number; createdAt?: string | number }>(
  bids: T[],
): T[] {
  return [...bids].sort((a, b) => {
    const amountA = a.amount ?? a.price ?? 0;
    const amountB = b.amount ?? b.price ?? 0;
    if (amountB !== amountA) return amountB - amountA;
    const timeA = new Date(a.at ?? a.createdAt ?? 0).getTime();
    const timeB = new Date(b.at ?? b.createdAt ?? 0).getTime();
    return timeB - timeA;
  });
}
