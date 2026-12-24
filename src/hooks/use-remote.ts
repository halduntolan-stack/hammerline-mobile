import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type DependencyList } from 'react';
import { AppState } from 'react-native';

import { errorMessage } from '@/lib/api';

/** Data older than this is fetched again when its screen is shown or the app is reopened. */
const STALE_MS = 15_000;

type RemoteState<T> = {
  data: T | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
};

/**
 * Basit veri çekme kancası: yükleme / yenileme / hata durumlarını yönetir,
 * ekran kapanırken isteği iptal eder ve art arda gelen yanıtların eski veriyi
 * ezmesini engeller.
 */
export function useRemote<T>(
  fetcher: (signal: AbortSignal) => Promise<T>,
  deps: DependencyList,
  options: { auto?: boolean } = {},
) {
  const { auto = true } = options;
  const [state, setState] = useState<RemoteState<T>>({
    data: null,
    loading: auto,
    refreshing: false,
    error: null,
  });

  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const requestId = useRef(0);
  const controllerRef = useRef<AbortController | null>(null);
  const mounted = useRef(true);
  const loadedAt = useRef(0);
  const inFlight = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      controllerRef.current?.abort();
    };
  }, []);

  const load = useCallback(async (mode: 'initial' | 'refresh' | 'silent') => {
    const id = ++requestId.current;
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    inFlight.current = true;

    setState((previous) => ({
      ...previous,
      loading: mode === 'initial' && !previous.data,
      refreshing: mode === 'refresh',
      error: mode === 'silent' ? previous.error : null,
    }));

    try {
      const data = await fetcherRef.current(controller.signal);
      if (!mounted.current || id !== requestId.current) return;
      loadedAt.current = Date.now();
      setState({ data, loading: false, refreshing: false, error: null });
    } catch (error) {
      if (!mounted.current || id !== requestId.current) return;
      if (controller.signal.aborted) return;
      setState((previous) => ({
        ...previous,
        loading: false,
        refreshing: false,
        // A failed background update keeps the data on screen.
        error: mode === 'silent' && previous.data ? null : errorMessage(error),
      }));
    } finally {
      if (id === requestId.current) inFlight.current = false;
    }
  }, []);

  useEffect(() => {
    if (!auto) return;
    void load('initial');
    // Deps ekran tarafında belirlenir (arama/filtre gibi parametreler).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  /** Bring the screen up to date without a spinner. */
  const revive = useCallback(() => {
    if (!auto || inFlight.current || Date.now() - loadedAt.current < STALE_MS) return;
    void load(loadedAt.current ? 'silent' : 'initial');
  }, [auto, load]);

  useFocusEffect(
    useCallback(() => {
      revive();
      const sub = AppState.addEventListener('change', (next) => {
        if (next === 'active') revive();
      });
      return () => sub.remove();
    }, [revive]),
  );

  const reload = useCallback(() => {
    void load('initial');
  }, [load]);

  const refresh = useCallback(() => {
    void load('refresh');
  }, [load]);

  /** Kullanıcıya spinner göstermeden arka planda yenile (canlı senkron). */
  const silentReload = useCallback(() => {
    void load('silent');
  }, [load]);

  /** Veriyi yeniden çekmeden yerel olarak güncelle (iyimser UI). */
  const mutate = useCallback((updater: (current: T | null) => T | null) => {
    setState((previous) => ({ ...previous, data: updater(previous.data) }));
  }, []);

  return {
    ...state,
    reload,
    refresh,
    silentReload,
    mutate,
  };
}
