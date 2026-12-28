import type { LotFeeBreakdown as Fees } from './types';
import type { Key } from './i18n';

// Buyer cost for a hammer price. VAT has no platform default: the auction house
// enters its own rates in the panel (on the buyer's premium and, where its
// country requires it, on the hammer price). Not entered = nothing is added and
// the page says that the house confirms VAT. Same rates for every buyer; removal
// or refund on export is handled by the house. Must match calcFees in
// hammerline-api and src/lib/fees.ts in hammerline-frontend.
export function buyerFees(hammer: number, fees?: Fees | null) {
  const price = Math.max(0, Number(hammer) || 0);
  const commissionRatePct = Number(fees?.commissionRatePct ?? 10);
  const vatPremiumPct = Number(fees?.vatPremiumPct) || 0;
  const vatHammerPct = Number(fees?.vatHammerPct) || 0;
  const vatSet = !!fees?.vatSet;
  const commission = Math.round(price * commissionRatePct / 100);
  const vat = vatSet ? Math.round((commission * vatPremiumPct + price * vatHammerPct) / 100) : 0;
  return { price, commission, vat, total: price + commission + vat, commissionRatePct, vatPremiumPct, vatHammerPct, vatSet };
}

type T = (key: Key, vars?: Record<string, string | number>) => string;

/** "VAT (20% on the premium)" — empty rates are left out. */
export function vatLabel(f: ReturnType<typeof buyerFees>, t: T) {
  const parts = [
    f.vatPremiumPct ? `${f.vatPremiumPct}% ${t('fees.onPremium')}` : '',
    f.vatHammerPct ? `${f.vatHammerPct}% ${t('fees.onHammer')}` : '',
  ].filter(Boolean);
  return `${t('common.vat')} (${parts.join(', ') || '0%'})`;
}

export function vatNote(f: ReturnType<typeof buyerFees>, t: T) {
  if (!f.vatSet) return t('fees.vatNotSet');
  return f.vatPremiumPct || f.vatHammerPct ? t('fees.vatExport') : '';
}
