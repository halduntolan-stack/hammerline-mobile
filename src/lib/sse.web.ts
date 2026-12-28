import type { SSEHandle, SSEListener } from './sse-types';

/**
 * Web SSE bağlantısı: tarayıcının yerleşik EventSource'u.
 * Ek başlık göndermediği için CORS preflight tetiklemez; token URL'de taşınır.
 */
export function createSSEConnection(url: string): SSEHandle {
  const source = new EventSource(url);

  return {
    addEventListener: (type, listener) => {
      source.addEventListener(type, (event) => {
        listener({
          type,
          data: (event as MessageEvent).data ?? null,
        });
      });
    },
    close: () => source.close(),
  };
}

export type { SSEHandle, SSEListener };
