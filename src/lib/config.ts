/**
 * API yapılandırması.
 *
 * Taban adres `EXPO_PUBLIC_API_URL` ortam değişkeninden okunur; alan adı
 * hammerline.bid'e geçtiğinde yalnızca bu env değişkeni güncellenir.
 * (Metro, EXPO_PUBLIC_* değişkenlerini derleme sırasında koda inline eder.)
 */
const DEFAULT_API_URL = 'https://hammerline.bid';

function normalizeBaseUrl(value: string): string {
  return value.trim().replace(/\/+$/, '');
}

export const API_URL = normalizeBaseUrl(process.env.EXPO_PUBLIC_API_URL ?? DEFAULT_API_URL);

/**
 * Göreli görsel yollarını mutlak adrese çevirir.
 *
 * Sunucu görselleri iki biçimde döner:
 *  - çıplak dosya adı: "seller-3-lot-123.jpg"  → <API_URL>/media/seller-3-lot-123.jpg
 *  - kök göreli yol:   "/uploads/x.jpg"        → <API_URL>/uploads/x.jpg
 */
export function resolveMediaUrl(path?: string | null): string | undefined {
  if (!path) return undefined;
  const trimmed = path.trim();
  if (!trimmed) return undefined;
  if (/^(https?:)?\/\//i.test(trimmed) || trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
    return trimmed;
  }
  if (trimmed.startsWith('/')) return `${API_URL}${trimmed}`;
  return `${API_URL}/media/${trimmed}`;
}

/** SSE uç noktası: token opsiyonel, query string üzerinden gönderilir (CORS preflight'ı önlemek için). */
export function buildStreamUrl(token?: string | null): string {
  const base = `${API_URL}/api/stream`;
  return token ? `${base}?token=${encodeURIComponent(token)}` : base;
}
