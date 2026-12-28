import EventSource from 'react-native-sse';

import type { SSEHandle, SSEListener } from './sse-types';

/**
 * Native SSE bağlantısı (iOS/Android).
 *
 * `pollingInterval: 0` → kütüphanenin kendi yeniden bağlanması kapalı; yeniden
 * bağlanma LiveProvider'daki üstel geri çekilme ile yönetilir.
 * `timeout: 0` → sunucu sessiz kalsa bile bağlantı istemci tarafından kesilmez
 * (ölü bağlantı bekçisi LiveProvider'da).
 */
export function createSSEConnection(url: string): SSEHandle {
  const source = new EventSource(url, {
    pollingInterval: 0,
    timeout: 0,
    debug: false,
  });

  return {
    addEventListener: (type, listener) => {
      // react-native-sse olay tipleri jenerik; dinleyici imzası uyumlu.
      (source as unknown as { addEventListener: (t: string, l: SSEListener) => void }).addEventListener(
        type,
        listener,
      );
    },
    close: () => source.close(),
  };
}
