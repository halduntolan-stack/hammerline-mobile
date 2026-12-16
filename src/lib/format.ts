/**
 * Locale-aware formatting helpers (Intl based, with safe fallbacks for Hermes).
 */
import type { Locale } from './i18n';

const INTL_LOCALE: Record<Locale, string> = {
  en: 'en-GB',
  fr: 'fr-FR',
  de: 'de-DE',
  es: 'es-ES',
};

function intlLocale(locale: Locale): string {
  return INTL_LOCALE[locale] || 'en-GB';
}

export type DisplayCurrency = 'USD' | 'EUR' | 'GBP';

let displayCurrency: DisplayCurrency = 'USD';
let displayRate = 50.8;

export function setDisplayMoney(currency: string, rate: number) {
  if (currency === 'USD' || currency === 'EUR' || currency === 'GBP') displayCurrency = currency;
  if (Number(rate) > 0) displayRate = Number(rate);
}

export function getDisplayMoney() { return { currency: displayCurrency, rate: displayRate }; }

const cache = new Map<string, Intl.NumberFormat>();

function moneyFormat(locale: Locale, decimals: number, currency: string = displayCurrency): Intl.NumberFormat | null {
  const key = `m:${locale}:${decimals}:${currency}`;
  if (cache.has(key)) return cache.get(key)!;
  try {
    const f = new Intl.NumberFormat(intlLocale(locale), {
      style: 'currency',
      currency,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    cache.set(key, f);
    return f;
  } catch {
    return null;
  }
}

function numberFormat(locale: Locale, decimals: number): Intl.NumberFormat | null {
  const key = `n:${locale}:${decimals}`;
  if (cache.has(key)) return cache.get(key)!;
  try {
    const f = new Intl.NumberFormat(intlLocale(locale), {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    cache.set(key, f);
    return f;
  } catch {
    return null;
  }
}

export function formatMoney(
  value: number | null | undefined,
  locale: Locale = 'en',
  decimals = 0,
  options?: { currency?: DisplayCurrency; noConvert?: boolean },
): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  const currency = options?.currency ?? displayCurrency;
  const amount = options?.noConvert ? Number(value) : Number(value) / displayRate;
  const f = moneyFormat(locale, decimals, currency);
  if (f) {
    try {
      return f.format(amount).replace(/\u00a0/g, ' ');
    } catch {
      /* fallback */
    }
  }
  return `${formatNumber(amount, locale, decimals)} ${currency}`;
}

export function formatLotMoney(
  value: number | null | undefined,
  locale: Locale = 'en',
  currency: string | null | undefined = 'USD',
  decimals = 0,
): string {
  const c = String(currency || 'USD').toUpperCase();
  if (c === 'TRY') return formatMoney(value, locale, decimals);
  return formatMoney(value, locale, decimals, { currency: c as DisplayCurrency, noConvert: true });
}

export function formatNumber(value: number | null | undefined, locale: Locale = 'en', decimals = 0): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  const amount = Number(value);
  const f = numberFormat(locale, decimals);
  if (f) {
    try {
      return f.format(amount);
    } catch {
      /* fallback */
    }
  }
  const fixed = amount.toFixed(decimals);
  const [intPart, decPart] = fixed.split('.');
  const withSeparators = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, locale === 'en' ? ',' : '.');
  return decPart ? `${withSeparators}${locale === 'en' ? '.' : ','}${decPart}` : withSeparators;
}

export function formatDate(value?: string | number | null, withTime = true, locale: Locale = 'en'): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return typeof value === 'string' ? value : '—';
  try {
    return new Intl.DateTimeFormat(intlLocale(locale), {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 16).replace('T', ' ');
  }
}

export function formatDateTimeShort(value?: string | number | null, locale: Locale = 'en'): string {
  return formatDate(value, true, locale);
}

export type Countdown = {
  totalMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  ended: boolean;
};

export function computeCountdown(targetMs?: number | string | null, now = Date.now()): Countdown {
  const diff = Number(targetMs ?? 0) - now;
  const remaining = Math.max(0, diff);
  return {
    totalMs: diff,
    days: Math.floor(remaining / 86_400_000),
    hours: Math.floor((remaining % 86_400_000) / 3_600_000),
    minutes: Math.floor((remaining % 3_600_000) / 60_000),
    seconds: Math.floor((remaining % 60_000) / 1000),
    ended: diff <= 0,
  };
}

export function formatCountdown(c: Countdown, locale: Locale = 'en'): string {
  if (c.ended) return locale === 'fr' ? 'Terminé' : locale === 'de' ? 'Beendet' : locale === 'es' ? 'Finalizada' : 'Ended';
  const pad = (n: number) => String(n).padStart(2, '0');
  const clock = `${pad(c.hours)}:${pad(c.minutes)}:${pad(c.seconds)}`;
  const d = locale === 'fr' ? 'j' : locale === 'de' ? 'T' : locale === 'es' ? 'd' : 'd';
  return c.days > 0 ? `${c.days}${d} ${clock}` : clock;
}

export function formatRelative(value?: string | number | null, locale: Locale = 'en'): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const diff = Date.now() - date.getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return locale === 'fr' ? 'à l’instant' : locale === 'de' ? 'gerade eben' : locale === 'es' ? 'ahora mismo' : 'just now';
  if (minutes < 60) return `${minutes} ${locale === 'fr' ? 'min' : locale === 'de' ? 'Min.' : locale === 'es' ? 'min' : 'min'}`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${locale === 'fr' ? 'h' : locale === 'de' ? 'Std.' : locale === 'es' ? 'h' : 'h'}`;
  return formatDate(date.getTime(), false, locale);
}

export function initials(name?: string | null): string {
  if (!name) return '?';
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase() ?? '')
    .join('');
}
