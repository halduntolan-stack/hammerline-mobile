import { API_URL } from './config';
import type {
  AfterHammerLot,
  Auction,
  TranslationBundle,
  AuctionResult,
  AuctionsResponse,
  AuthResponse,
  HeroSlide,
  ID,
  Lot,
  LotsResponse,
  PrivateSale,
  SelectArtist,
  SelectArtistCard,
  SelectCategory,
  MyProfile,
  NotificationItem,
  GlobalSettings,
  SiteInfo,
  SiteResponse,
  SliderAd,
  UpcomingPreview,
  User,
} from './types';

/**
 * API istemcisi.
 *
 * - Token bellekte tutulur (`setApiToken`) ve her istekte otomatik olarak
 *   `Authorization: Bearer <token>` başlığına eklenir.
 * - 401 dönerse kayıtlı `onUnauthorized` dinleyicisi çağrılır; AuthProvider bu
 *   sayede oturumu kapatıp kullanıcıyı giriş ekranına yönlendirir.
 * - Ağ hataları ve HTTP hataları `ApiError` olarak normalize edilir.
 */

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }

  get isNetworkError(): boolean {
    return this.status === 0;
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }
}

let authToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function setApiToken(token: string | null): void {
  authToken = token;
}

export function getApiToken(): string | null {
  return authToken;
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

/** Herhangi bir hatayı kullanıcıya gösterilecek Türkçe metne çevirir. */
export function errorMessage(error: unknown, translate?: (key: string) => string): string {
  const raw = error instanceof ApiError ? error.message : error instanceof Error ? error.message : '';
  const m = String(raw || '');
  const code = error instanceof ApiError && error.data && typeof error.data === 'object'
    ? String((error.data as Record<string, unknown>).code || '')
    : '';
  if (code === 'PASSWORD_CHANGE_REQUIRED' || /geçici şifre|temporary password|change.*password/i.test(m)) {
    return translate ? translate('error.passwordChangeRequired') : 'For your security, change your temporary password before bidding.';
  }
  if (code === 'KYC' || /KYC|kimlik doğrulama|doğrulan/i.test(m)) {
    return translate ? translate('error.kycRequired') : 'Complete your identity verification before bidding.';
  }
  const say = (key: string, english: string) => (translate ? translate(key) : english);
  if (error instanceof ApiError && error.isNetworkError) return say('error.network', 'Network error. Check your connection.');
  if (error instanceof ApiError && error.status === 429) return say('auth.tooMany', 'Too many attempts. Please try again in a few minutes.');
  if (/kapan|kapal|açık değil|sona er|zaman|süre|expired|closed|not live/i.test(m)) return say('lot.closedError', 'This lot is no longer open for bidding.');
  if (/en yüksek|already the highest|already highest/i.test(m)) return say('lot.alreadyHighest', 'You already have the highest bid.');
  if (/düşük|artır|yüksel|too low|bid must/i.test(m)) return say('lot.tooLow', 'The bid amount is below the next required increment.');
  if (/limit/i.test(m)) return say('lot.aboveLimit', 'This bid is above your bidding limit.');
  if ((error instanceof ApiError && error.status === 401) || /giriş|oturum|unauthor|session/i.test(m)) return say('error.signInAgain', 'Please sign in again.');
  return say('error.generic', 'Something went wrong. Please try again.');
}

/** Text for a failed sign-in, registration or form: no connection and too many attempts are told apart from a refusal. */
export function authErrorKey<T extends string>(error: unknown, refused: T): T | 'error.network' | 'auth.tooMany' | 'auth.generic' {
  if (!(error instanceof ApiError)) return 'auth.generic';
  if (error.isNetworkError) return 'error.network';
  if (error.status === 429) return 'auth.tooMany';
  if (error.status >= 500 || error.status === 404) return 'auth.generic';
  return refused;
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /** Gövde yoksa `undefined` bırakın: bazı uçlar (örn. /bid) gövde kabul etmiyor. */
  body?: unknown;
  auth?: boolean;
  timeoutMs?: number;
  signal?: AbortSignal;
};

const DEFAULT_TIMEOUT_MS = 20_000;

function extractErrorMessage(payload: unknown, status: number): string {
  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>;
    for (const key of ['error', 'message', 'detail', 'hata'] as const) {
      const value = record[key];
      if (typeof value === 'string' && value.trim()) return value.trim();
    }
  }
  if (status === 429) return 'Too many requests. Please wait and try again.';
  if (status === 401) return 'Your session has expired. Please sign in again.';
  if (status === 403) return 'You do not have permission for this action.';
  if (status === 404) return 'The requested record was not found.';
  if (status >= 500) return 'The server had a problem. Please try again.';
  return `Request failed (HTTP ${status}).`;
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true, timeoutMs = DEFAULT_TIMEOUT_MS, signal } = options;

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const abortFromCaller = () => controller.abort();
  signal?.addEventListener('abort', abortFromCaller);

  const headers: Record<string, string> = { Accept: 'application/json', 'Cache-Control': 'no-cache' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth && authToken) headers.Authorization = `Bearer ${authToken}`;

  try {
    const response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });

    const payload = await readBody(response);

    if (!response.ok) {
      // Yalnızca kimlik doğrulamalı bir istek 401 dönerse oturumu kapat.
      // (Giriş ekranında yanlış şifre de 401 dönebilir; o durumda oturum yoktur.)
      if (response.status === 401 && authToken) {
        unauthorizedHandler?.();
      }
      throw new ApiError(extractErrorMessage(payload, response.status), response.status, payload);
    }

    return payload as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (timedOut) {
      throw new ApiError('The server did not respond. Check your connection.', 0);
    }
    if (signal?.aborted) throw error;
    throw new ApiError(
      'Could not reach the server. Check your internet connection.',
      0,
    );
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abortFromCaller);
  }
}

/* ---------------------------------------------------------------------------
 * Normalizasyon yardımcıları: sunucu {lots:[...]} benzeri sarmalayıcılar döner.
 * Beklenmeyen/eksik alanlarda uygulamanın çökmemesi için savunmacı davranıyoruz.
 * ------------------------------------------------------------------------- */

function asArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  return [];
}

function pickArray<T>(payload: unknown, keys: string[]): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>;
    for (const key of keys) {
      const value = record[key];
      if (Array.isArray(value)) return value as T[];
    }
  }
  return [];
}

/* --------------------------------- Uçlar --------------------------------- */

export interface FxResponse { base: string; display: string[]; rates: Record<string, number>; updatedAt: number; source: string }

export async function fetchFx(signal?: AbortSignal): Promise<FxResponse> {
  return request<FxResponse>('/api/global/fx', { signal, auth: false });
}

export async function fetchPrivateSales(signal?: AbortSignal): Promise<PrivateSale[]> {
  const data = await request<{ sales: PrivateSale[] }>('/api/global/private-sales', { signal, auth: false });
  return data?.sales ?? [];
}

export async function fetchPrivateSale(id: ID, signal?: AbortSignal): Promise<PrivateSale> {
  const data = await request<{ sale: PrivateSale }>(`/api/global/private-sales/${encodeURIComponent(String(id))}`, { signal, auth: false });
  if (!data?.sale) throw new ApiError('Work not found.', 404);
  return data.sale;
}

export async function fetchSelectCategories(lang: string, signal?: AbortSignal): Promise<SelectCategory[]> {
  const data = await request<{ categories: SelectCategory[] }>(`/api/global/select-categories?lang=${encodeURIComponent(lang)}`, { signal, auth: false });
  return asArray<SelectCategory>(data?.categories);
}

export async function fetchSelectArtists(signal?: AbortSignal): Promise<SelectArtistCard[]> {
  const data = await request<{ artists: SelectArtistCard[] }>('/api/global/select-artists', { signal, auth: false });
  return asArray<SelectArtistCard>(data?.artists);
}

export async function fetchSelectArtist(slug: string, lang: string, signal?: AbortSignal): Promise<SelectArtist> {
  return request<SelectArtist>(`/api/global/select-artists/${encodeURIComponent(slug)}?lang=${encodeURIComponent(lang)}`, { signal, auth: false });
}

export async function submitPrivateEnquiry(id: ID, payload: { name: string; email: string; phone?: string; message?: string; consent: boolean; offerAmount?: number }): Promise<void> {
  await request(`/api/global/private-sales/${encodeURIComponent(String(id))}/enquiry`, { method: 'POST', auth: false, body: payload });
}

export async function fetchSite(signal?: AbortSignal): Promise<SiteInfo | null> {
  const data = await request<SiteResponse>('/api/site', { signal });
  return data?.site ?? null;
}

export async function fetchAuctions(signal?: AbortSignal): Promise<Auction[]> {
  const data = await request<AuctionsResponse>('/api/auctions', { signal });
  return asArray<Auction>(data?.auctions);
}

export async function fetchLots(signal?: AbortSignal): Promise<LotsResponse> {
  const data = await request<LotsResponse>('/api/lots', { signal });
  return { lots: asArray<Lot>(data?.lots), artists: asArray(data?.artists) };
}

export async function fetchLot(id: ID, signal?: AbortSignal): Promise<Lot> {
  const data = await request<{ lot: Lot }>(`/api/lots/${encodeURIComponent(String(id))}`, {
    signal,
  });
  if (!data?.lot) throw new ApiError('Lot not found.', 404);
  return data.lot;
}

export async function fetchAfterHammerLots(signal?: AbortSignal): Promise<AfterHammerLot[]> {
  const data = await request<{ lots: AfterHammerLot[] }>('/api/global/after-the-hammer', { signal, auth: false });
  return asArray<AfterHammerLot>(data?.lots);
}

export async function fetchAfterHammerLot(id: ID, signal?: AbortSignal): Promise<AfterHammerLot> {
  const data = await request<{ lot: AfterHammerLot }>(`/api/global/after-the-hammer/${encodeURIComponent(String(id))}`, { signal, auth: false });
  if (!data?.lot) throw new ApiError('Lot not found.', 404);
  return data.lot;
}

export async function submitAfterHammerOffer(payload: {
  lotId: number;
  amount: number;
  name: string;
  email: string;
  phone?: string;
  message?: string;
  consent: boolean;
}): Promise<void> {
  await request('/api/global/after-the-hammer/offers', { method: 'POST', auth: false, body: payload });
}

export async function fetchHero(signal?: AbortSignal): Promise<HeroSlide[]> {
  const data = await request<unknown>('/api/hero', { signal });
  return pickArray<HeroSlide>(data, ['slides', 'hero', 'heroSlides', 'items']);
}

/** Site ana sayfasındaki tanıtım slider'ı (aktif slider reklamları). */
export async function fetchSliderAds(signal?: AbortSignal): Promise<SliderAd[]> {
  const data = await request<{ ads?: SliderAd[] }>('/api/slider-ads', { signal, auth: false });
  return asArray<SliderAd>(data?.ads);
}

/** Site ile aynı yaklaşan önizleme kartları. */
export async function fetchPreviews(signal?: AbortSignal): Promise<UpcomingPreview[]> {
  const data = await request<{ previews?: UpcomingPreview[] }>('/api/global/previews', { signal, auth: false });
  return asArray<UpcomingPreview>(data?.previews);
}

export async function fetchResults(signal?: AbortSignal): Promise<AuctionResult[]> {
  const data = await request<unknown>('/api/results', { signal });
  return pickArray<AuctionResult>(data, ['results', 'items', 'lots']);
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  return request<AuthResponse>('/api/auth/login', {
    method: 'POST',
    auth: false,
    body: { email, password },
  });
}

export type RegisterPayload = {
  name: string;
  email: string;
  password: string;
  country: string;
  ageConfirmed: true;
  consent: true;
  /** Language chosen in the app: the confirmation e-mail goes out in it. */
  lang: string;
};

export async function register(payload: RegisterPayload): Promise<AuthResponse> {
  return request<AuthResponse>('/api/global/register-quick', {
    method: 'POST',
    auth: false,
    body: payload,
  });
}

export async function fetchSettings(): Promise<GlobalSettings> {
  return request<GlobalSettings>('/api/global/settings', { auth: false });
}

export async function fetchTranslations(): Promise<TranslationBundle> {
  return request<TranslationBundle>('/api/global/translations', { auth: false });
}

export async function requestAccountDeletion(): Promise<void> {
  await request('/api/global/account-deletion-request', { method: 'POST' });
}

export async function fetchMyProfile(signal?: AbortSignal): Promise<MyProfile> {
  return request<MyProfile>('/api/me', { signal });
}

export async function fetchMe(): Promise<User> {
  const data = await request<{ user?: User }>('/api/me');
  if (!data?.user) throw new ApiError('Could not load your profile.', 401);
  return data.user;
}

/**
 * Teklif verir. Sözleşme gereği GÖVDE GÖNDERİLMEZ; sunucu sıradaki peyi
 * kendi hesaplar ve güncel lot nesnesini döner.
 */
export async function placeBid(lotId: ID): Promise<Lot> {
  const data = await request<{ lot?: Lot }>(`/api/lots/${encodeURIComponent(String(lotId))}/bid`, {
    method: 'POST',
  });
  if (!data?.lot) throw new ApiError('No bid response received.', 500, data);
  return data.lot;
}

export async function placeAutobid(lotId: ID, max: number): Promise<Lot> {
  const data = await request<{ lot?: Lot }>(
    `/api/lots/${encodeURIComponent(String(lotId))}/autobid`,
    { method: 'POST', body: { max } },
  );
  if (!data?.lot) throw new ApiError('No auto-bid response received.', 500, data);
  return data.lot;
}

export async function toggleFollow(lotId: ID): Promise<boolean> {
  const data = await request<{ following?: boolean }>(
    `/api/lots/${encodeURIComponent(String(lotId))}/follow`,
    { method: 'POST' },
  );
  return Boolean(data?.following);
}

export async function remindAuction(auctionId: ID): Promise<void> {
  await request(`/api/auctions/${encodeURIComponent(String(auctionId))}/remind`, { method: 'POST' });
}

export async function fetchNotifications(): Promise<{ notifications: NotificationItem[]; unread: number }> {
  const data = await request<{ notifications?: NotificationItem[]; unread?: number }>('/api/notifications');
  return { notifications: Array.isArray(data?.notifications) ? data.notifications : [], unread: Number(data?.unread) || 0 };
}

export async function markNotificationsRead(ids?: number[]): Promise<void> {
  await request('/api/notifications/read', { method: 'POST', body: { ids } });
}

export async function applyHouse(payload: {
  companyName: string;
  contactName: string;
  email: string;
  phone?: string;
  website?: string;
  country?: string;
  city?: string;
  about?: string;
}): Promise<{ ok: boolean; id: number }> {
  return request('/api/global/apply', { method: 'POST', body: payload, auth: false });
}

export async function forgotPassword(email: string, lang: string): Promise<{ ok: boolean }> {
  return request('/api/global/forgot-password', { method: 'POST', auth: false, body: { email, lang } });
}

export async function resetPassword(token: string, newPassword: string): Promise<{ ok: boolean }> {
  return request('/api/global/reset-password', { method: 'POST', auth: false, body: { token, newPassword } });
}
