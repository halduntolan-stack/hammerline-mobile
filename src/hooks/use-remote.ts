import { useCallback, useEffect, useRef, useState, type DependencyList } from 'react';

import { errorMessage } from '@/lib/api';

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

    setState((previous) => ({
      ...previous,
      loading: mode === 'initial' && !previous.data,
      refreshing: mode === 'refresh',
      error: mode === 'silent' ? previous.error : null,
    }));

    try {
      const data = await fetcherRef.current(controller.signal);
      if (!mounted.current || id !== requestId.current) return;
      setState({ data, loading: false, refreshing: false, error: null });
    } catch (error) {
      if (!mounted.current || id !== requestId.current) return;
      if (controller.signal.aborted) return;
      setState((previous) => ({
        ...previous,
        loading: false,
        refreshing: false,
        error: errorMessage(error),
      }));
    }
  }, []);

  useEffect(() => {
    if (!auto) return;
    void load('initial');
    // Deps ekran tarafında belirlenir (arama/filtre gibi parametreler).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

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
