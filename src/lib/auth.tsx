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

import { registerForPushNotifications, unregisterForPushNotifications } from './push';

import {
  ApiError,
  fetchMe,
  login as loginRequest,
  register as registerRequest,
  setApiToken,
  setUnauthorizedHandler,
  type RegisterPayload,
} from './api';
import { clearStoredToken, getStoredToken, saveToken } from './storage';
import type { User } from './types';

/**
 * Kimlik yönetimi.
 *
 * Token expo-secure-store'da saklanır, API istemcisine otomatik olarak enjekte
 * edilir. API'den 401 gelirse oturum kapatılır ve kullanıcıya "oturum süresi
 * doldu" bilgisi gösterilir. Token değiştiğinde LiveProvider SSE bağlantısını
 * yeni token ile yeniden kurar.
 */
type AuthContextValue = {
  user: User | null;
  token: string | null;
  /** İlk açılışta secure-store okunurken true. */
  bootstrapping: boolean;
  isAuthenticated: boolean;
  sessionExpired: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => Promise<void>;
  dismissSessionExpired: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [bootstrapping, setBootstrapping] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const applySession = useCallback(async (nextToken: string, nextUser: User) => {
    setApiToken(nextToken);
    await saveToken(nextToken);
    if (!mounted.current) return;
    setToken(nextToken);
    setUser(nextUser);
    setSessionExpired(false);
    // The sign-in answer has no phone number; the full profile fills the forms.
    void fetchMe().then((me) => { if (mounted.current) setUser((current) => (current && current.id === me.id ? me : current)); }).catch(() => undefined);
    void registerForPushNotifications(nextToken);
  }, []);

  const clearSession = useCallback(async (expired = false) => {
    await unregisterForPushNotifications();
    setApiToken(null);
    await clearStoredToken();
    if (!mounted.current) return;
    setToken(null);
    setUser(null);
    if (expired) setSessionExpired(true);
  }, []);

  // API istemcisi 401 gördüğünde oturumu kapat.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      void clearSession(true);
    });
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  // Açılışta saklanan token ile oturumu geri yükle.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      const stored = await getStoredToken();
      if (cancelled) return;
      if (!stored) {
        setBootstrapping(false);
        return;
      }
      setApiToken(stored);
      try {
        const me = await fetchMe();
        if (cancelled || !mounted.current) return;
        setToken(stored);
        setUser(me);
        void registerForPushNotifications(stored);
      } catch (error) {
        // Yalnızca token gerçekten geçersizse (401) oturumu temizle.
        // Ağ hatasında token korunur; bağlantı gelince uygulama yeniden açıldığında
        // oturum doğrulanır.
        if (error instanceof ApiError && error.status === 401) {
          await clearStoredToken();
          setApiToken(null);
        }
      } finally {
        if (!cancelled) setBootstrapping(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const response = await loginRequest(email.trim(), password);
      await applySession(response.token, response.user);
      return response.user;
    },
    [applySession],
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const response = await registerRequest(payload);
      await applySession(response.token, response.user);
      return response.user;
    },
    [applySession],
  );

  const logout = useCallback(async () => {
    await clearSession(false);
  }, [clearSession]);

  const dismissSessionExpired = useCallback(() => setSessionExpired(false), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      bootstrapping,
      isAuthenticated: Boolean(token && user),
      sessionExpired,
      login,
      register,
      logout,
      dismissSessionExpired,
    }),
    [user, token, bootstrapping, sessionExpired, login, register, logout, dismissSessionExpired],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth, AuthProvider içinde kullanılmalıdır.');
  return context;
}
