import NetInfo from '@react-native-community/netinfo';
import { AppState, type AppStateStatus } from 'react-native';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { fetchLot } from './api';
import { buildStreamUrl } from './config';
import { createSSEConnection } from './sse';
import type { SSEHandle } from './sse-types';
import { useAuth } from './auth';
import type { ID, Lot } from './types';

/**
 * ============================================================================
 * CANLI SENKRON MİMARİSİ (SSE)
 * ============================================================================
 *
 * Web sitesi ve mobil uygulama aynı Node.js sunucusunun SSE akışını dinler:
 *
 *   GET /api/stream?token=<token>   (token opsiyonel)
 *
 * Olaylar: `lot-update`, `lots-update`, `lot-closed`, `bid-placed`,
 * `site-update` ve sunucunun gönderdiği diğer isimlendirilmiş olaylar.
 *
 * Akış:
 *  1. `LiveProvider` uygulama öne geldiğinde (AppState === 'active'), cihaz
 *     çevrimiçiyken ve oturum geri yüklemesi bittikten sonra aboneliği açar.
 *  2. Gelen olayın içinde lot nesnesi varsa doğrudan önbelleğe yazılır; yoksa
 *     olaydan çıkarılan lot id'si için `GET /api/lots/:id` ile tazelenir
 *     (id başına 250 ms debounce + uçuştaki istek tekrarını engelleme).
 *  3. Tazelenen/yenilenen lot `lots` önbelleğine yazılır. Ekranlar bu önbelleği
 *     okuduğu için lot detayı, ana sayfa ve liste aynı anda güncellenir; liste
 *     ekranları ayrıca `revision` artışında listeyi sessizce yeniden çeker
 *     (yeni lot eklenmiş/kapanmış olabilir).
 *  4. Bağlantı koparsa üstel geri çekilme (1s → 2s → 4s ... max 15s, jitter)
 *     ile yeniden denenir. Uygulama arka plana geçince bağlantı kapatılır
 *     (pil/veri tasarrufu), öne gelince anında yeniden açılır.
 *  5. 45 saniye boyunca hiç olay gelmezse (ölü ama açık görünen bağlantı)
 *     bağlantı zorla yeniden kurulur.
 *  6. Token query string ile gönderilir; böylece web'de Authorization başlığı
 *     nedeniyle CORS preflight (OPTIONS) tetiklenmez.
 *
 * Teklif verirken iyimser güncelleme `useBidActions` içinde yapılır: önce
 * tahmini tutar önbelleğe yazılır, sunucu yanıtı gelince gerçek lot ile
 * düzeltilir; hata olursa önceki lot geri yüklenir.
 * ============================================================================
 */

export type LiveStatus = 'idle' | 'connecting' | 'live' | 'retrying' | 'offline' | 'paused';

export type LiveEvent = {
  type: string;
  data: unknown;
  raw: string;
  receivedAt: number;
};

type LiveContextValue = {
  status: LiveStatus;
  /** Son SSE olayı (teşhis/UI için). */
  lastEvent: LiveEvent | null;
  /** Her olayda artan sayaç; liste ekranları buna abone olup yeniden çeker. */
  revision: number;
  /** Canlı lot önbelleği (id → Lot). */
  lots: Record<string, Lot>;
  /** Lot nesnesini önbelleğe yaz (SSE olayı, teklif yanıtı, detay fetch'i). */
  mergeLot: (lot: Lot) => void;
  /** Belirli bir lotu sunucudan tazele. */
  refreshLot: (id: ID) => Promise<Lot | null>;
  /** Bağlantıyı elle yeniden kur (ör. "Yenile" veya ağ geri geldi). */
  reconnect: () => void;
  isOnline: boolean;
};

const LiveContext = createContext<LiveContextValue | null>(null);

/**
 * Dinlenen olay adları. Sunucu sözleşmesinde doğrulananlar ilk grupta;
 * ileride eklenebilecek katalog olayları (yeni lot, müzayede güncellemesi vb.)
 * da savunmacı biçimde dinlenir — bilinmeyen adlar için dinleyici kaydı zararsızdır.
 */
const SSE_EVENT_TYPES = [
  'message',
  'lot-update',
  'lots-update',
  'lot-closed',
  'bid-placed',
  'site-update',
  // Olası ek olaylar (varsa aynı önbellek/tazeleme mantığıyla işlenir):
  'lot-created',
  'auction-update',
  'auction-closed',
  'results-update',
] as const;

const HEARTBEAT_TIMEOUT_MS = 45_000;
const MAX_RETRY_DELAY_MS = 15_000;
const LOT_REFRESH_DEBOUNCE_MS = 250;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function safeParse(raw: string): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return raw;
  }
}

function looksLikeLot(value: unknown): value is Lot {
  return isRecord(value) && 'id' in value && ('currentBid' in value || 'lotNo' in value || 'title' in value);
}

/** Olay yükünden lot nesnesini çıkarır (farklı sarmalayıcı biçimlerini tolere eder). */
function extractLot(payload: unknown): Lot | null {
  if (!isRecord(payload)) return null;
  const direct = payload.lot ?? payload.data ?? payload.updatedLot;
  if (looksLikeLot(direct)) return direct;
  if (isRecord(direct) && isRecord(direct.lot) && looksLikeLot(direct.lot)) return direct.lot;
  if (looksLikeLot(payload)) return payload;
  return null;
}

/** Olay yükünden lot id'sini çıkarır. */
function extractLotId(payload: unknown): string | null {
  if (!isRecord(payload)) return null;
  const candidates: unknown[] = [
    payload.lotId,
    payload.id,
    payload.lotNo,
    isRecord(payload.lot) ? payload.lot.id : undefined,
    isRecord(payload.data) ? (payload.data as Record<string, unknown>).id : undefined,
    isRecord(payload.data) && isRecord((payload.data as Record<string, unknown>).lot)
      ? ((payload.data as Record<string, unknown>).lot as Record<string, unknown>).id
      : undefined,
  ];
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate) return candidate;
    if (typeof candidate === 'number') return String(candidate);
  }
  return null;
}

function normalizeLotKey(id: ID): string {
  return String(id);
}

export function LiveProvider({ children }: { children: ReactNode }) {
  const { token, bootstrapping } = useAuth();
  const [status, setStatus] = useState<LiveStatus>('idle');
  const [lastEvent, setLastEvent] = useState<LiveEvent | null>(null);
  const [revision, setRevision] = useState(0);
  const [lots, setLots] = useState<Record<string, Lot>>({});
  const [isOnline, setIsOnline] = useState(true);
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');
  const [reconnectNonce, setReconnectNonce] = useState(0);

  const lastMessageAt = useRef(Date.now());
  const refreshTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const inFlightRefreshes = useRef<Set<string>>(new Set());
  const mergeLotRef = useRef<(lot: Lot) => void>(() => {});

  const mergeLot = useCallback((lot: Lot) => {
    if (!lot || lot.id === undefined || lot.id === null) return;
    const key = normalizeLotKey(lot.id);
    setLots((previous) => {
      const existing = previous[key];
      // Kısmi yanıtlarda alan kaybını önlemek için mevcut lot ile birleştir.
      const merged = existing ? { ...existing, ...lot } : lot;
      if (existing && shallowEqualLot(existing, merged)) return previous;
      return { ...previous, [key]: merged };
    });
  }, []);

  useEffect(() => {
    mergeLotRef.current = mergeLot;
  }, [mergeLot]);

  const refreshLot = useCallback(async (id: ID) => {
    const key = normalizeLotKey(id);
    if (inFlightRefreshes.current.has(key)) return null;
    inFlightRefreshes.current.add(key);
    try {
      const fresh = await fetchLot(id);
      mergeLotRef.current(fresh);
      return fresh;
    } catch {
      // Ağ hatasında önbellekteki veri korunur; bir sonraki olayda tekrar denenir.
      return null;
    } finally {
      inFlightRefreshes.current.delete(key);
    }
  }, []);

  /** Aynı lot için art arda gelen olaylarda tek istek atacak şekilde debounce eder. */
  const scheduleLotRefresh = useCallback(
    (id: string) => {
      const timers = refreshTimers.current;
      const existing = timers.get(id);
      if (existing) clearTimeout(existing);
      const timer = setTimeout(() => {
        timers.delete(id);
        void refreshLot(id);
      }, LOT_REFRESH_DEBOUNCE_MS);
      timers.set(id, timer);
    },
    [refreshLot],
  );

  // Uygulama ön/arka plan geçişleri.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next: AppStateStatus) => {
      setAppActive(next === 'active');
    });
    return () => subscription.remove();
  }, []);

  // Ağ durumu: çevrimdışıyken SSE'yi kapat, geri gelince yeniden bağlan.
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      const online =
        state.isConnected !== false && state.isInternetReachable !== false;
      setIsOnline(online);
    });
    void NetInfo.fetch().then((state) => {
      setIsOnline(state.isConnected !== false && state.isInternetReachable !== false);
    });
    return () => unsubscribe();
  }, []);

  // Token değişince (giriş/çıkış) akışı yeni kimlikle yeniden kur.
  const streamKey = useMemo(() => `${token ?? 'anon'}`, [token]);

  useEffect(() => {
    // Web'de SSE tarayıcı XHR'ı üzerinden çalışır; yine de aynı mantık kullanılır.
    if (bootstrapping) return;
    if (!appActive) {
      setStatus('paused');
      return;
    }
    if (!isOnline) {
      setStatus('offline');
      return;
    }

    let disposed = false;
    let source: SSEHandle | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let attempt = 0;

    const closeSource = () => {
      if (!source) return;
      try {
        source.close();
      } catch {
        /* yoksay */
      }
      source = null;
    };

    const handleEvent = (type: string, raw: string) => {
      lastMessageAt.current = Date.now();
      if (type === 'open' || type === 'error' || type === 'ping' || type === 'heartbeat') return;

      const data = safeParse(raw);
      const event: LiveEvent = { type, data, raw, receivedAt: Date.now() };
      setLastEvent(event);

      const lot = extractLot(data);
      if (lot) mergeLotRef.current(lot);

      const lotId = lot?.id !== undefined ? normalizeLotKey(lot.id) : extractLotId(data);
      if (lotId) scheduleLotRefresh(lotId);

      // Listeleri etkileyen olaylarda sayaç artır: ekranlar sessizce yeniden çeker.
      if (type === 'lots-update' || type === 'lot-closed' || type === 'bid-placed' || type === 'site-update') {
        setRevision((value) => value + 1);
      } else if (type === 'lot-update') {
        // Tek lot güncellemesi önbellek üzerinden yayılır; yine de listelerin
        // sıralaması (örn. güncel pey) değişebileceği için sayacı artırıyoruz.
        setRevision((value) => value + 1);
      }
    };

    const connect = () => {
      if (disposed) return;
      if (retryTimer) {
        clearTimeout(retryTimer);
        retryTimer = null;
      }
      closeSource();
      attempt += 1;
      setStatus(attempt === 1 ? 'connecting' : 'retrying');

      try {
        // Platforma göre SSE istemcisi: native'de react-native-sse, web'de yerleşik
        // EventSource. Token query string'de taşınır; başlık gönderilmez.
        const handle = createSSEConnection(buildStreamUrl(token));

        source = handle;

        handle.addEventListener('open', () => {
          if (disposed) return;
          attempt = 0;
          lastMessageAt.current = Date.now();
          setStatus('live');
        });

        handle.addEventListener('error', () => {
          if (disposed) return;
          closeSource();
          setStatus('retrying');
          // Üstel geri çekilme + jitter (1s, 2s, 4s, 8s, 15s...)
          const delay = Math.min(1000 * 2 ** Math.min(attempt, 4), MAX_RETRY_DELAY_MS);
          const jitter = Math.floor(Math.random() * 500);
          retryTimer = setTimeout(connect, delay + jitter);
        });

        for (const type of SSE_EVENT_TYPES) {
          handle.addEventListener(type, (event) => {
            if (disposed) return;
            handleEvent(type, event.data ?? '');
          });
        }
      } catch (error) {
        console.warn('[sse] Bağlantı kurulamadı', error);
        const delay = Math.min(1000 * 2 ** Math.min(attempt, 4), MAX_RETRY_DELAY_MS);
        retryTimer = setTimeout(connect, delay);
        setStatus('retrying');
      }
    };

    connect();

    // Ölü bağlantı bekçisi: uzun süre olay gelmezse yeniden bağlan.
    const watchdog = setInterval(() => {
      if (disposed) return;
      if (Date.now() - lastMessageAt.current > HEARTBEAT_TIMEOUT_MS) {
        lastMessageAt.current = Date.now();
        attempt = 0;
        connect();
      }
    }, 15_000);

    return () => {
      disposed = true;
      clearInterval(watchdog);
      if (retryTimer) clearTimeout(retryTimer);
      closeSource();
      setStatus('idle');
    };
  }, [appActive, bootstrapping, isOnline, scheduleLotRefresh, streamKey, token, reconnectNonce]);

  // Bileşen kaldırılırken bekleyen lot tazeleme zamanlayıcılarını temizle.
  useEffect(() => {
    const timers = refreshTimers.current;
    return () => {
      for (const timer of timers.values()) clearTimeout(timer);
      timers.clear();
    };
  }, []);

  const reconnect = useCallback(() => {
    lastMessageAt.current = Date.now();
    setReconnectNonce((value) => value + 1);
  }, []);

  const value = useMemo<LiveContextValue>(
    () => ({
      status,
      lastEvent,
      revision,
      lots,
      mergeLot,
      refreshLot,
      reconnect,
      isOnline,
    }),
    [status, lastEvent, revision, lots, mergeLot, refreshLot, reconnect, isOnline],
  );

  return <LiveContext.Provider value={value}>{children}</LiveContext.Provider>;
}

function shallowEqualLot(a: Lot, b: Lot): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) {
    if (a[key] !== b[key]) return false;
  }
  return true;
}

export function useLive(): LiveContextValue {
  const context = useContext(LiveContext);
  if (!context) throw new Error('useLive, LiveProvider içinde kullanılmalıdır.');
  return context;
}

/** SSE'den gelen güncel lotu (varsa) döndürür. */
export function useLiveLot(lotId?: ID): Lot | undefined {
  const { lots } = useLive();
  if (lotId === undefined || lotId === null) return undefined;
  return lots[String(lotId)];
}

/** Liste ekranlarında önbellekteki güncel lotlarla yerel listeyi birleştirir. */
export function mergeLotsWithLive(lots: Lot[], live: Record<string, Lot>): Lot[] {
  return lots.map((lot) => {
    const cached = live[String(lot.id)];
    return cached ? { ...lot, ...cached } : lot;
  });
}

/** Bağlantı durumunu Türkçe etikete çevirir. */
export function liveStatusLabel(status: LiveStatus, isOnline: boolean): string {
  if (!isOnline) return 'Çevrimdışı';
  switch (status) {
    case 'live':
      return 'Canlı';
    case 'connecting':
      return 'Bağlanıyor';
    case 'retrying':
      return 'Yeniden bağlanıyor';
    case 'paused':
      return 'Duraklatıldı';
    default:
      return 'Beklemede';
  }
}

