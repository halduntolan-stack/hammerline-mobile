/**
 * SSE istemcisi için platformdan bağımsız arayüz.
 *
 * - Native (iOS/Android): `sse.ts` → react-native-sse (XHR tabanlı)
 * - Web: `sse.web.ts` → tarayıcının yerleşik EventSource'u
 *
 * Web'de react-native-sse kullanılmıyor çünkü kütüphane `X-Requested-With`
 * başlığı gönderiyor; bu başlık CORS preflight (OPTIONS) tetikleyip akışın
 * kurulmasını engelleyebiliyor. Tarayıcının EventSource'u bu başlığı göndermez.
 */
export type SSEListener = (event: {
  type?: string;
  data?: string | null;
  message?: string;
}) => void;

export type SSEHandle = {
  addEventListener: (type: string, listener: SSEListener) => void;
  close: () => void;
};
