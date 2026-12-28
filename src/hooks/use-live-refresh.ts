import { useEffect, useRef } from 'react';

import { useLive } from '@/lib/live';

/**
 * SSE olayları geldikçe listeyi (debounce ile) sessizce yeniden çeker.
 *
 * Her olayda istek atmak yerine 1,2 saniyelik bir pencere beklenir; ardışık
 * teklifler tek bir listeye yansır. Lot satırları ayrıca `mergeLotsWithLive`
 * ile canlı önbellekten anında güncellenir.
 */
export function useLiveRefresh(callback: () => void, delay = 1200) {
  const { revision } = useLive();
  const callbackRef = useRef(callback);
  callbackRef.current = callback;
  const lastRevision = useRef(revision);

  useEffect(() => {
    if (revision === lastRevision.current) return;
    lastRevision.current = revision;
    const timer = setTimeout(() => callbackRef.current(), delay);
    return () => clearTimeout(timer);
  }, [delay, revision]);
}
