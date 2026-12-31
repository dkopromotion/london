'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

// OnlyTraffic counts an impression once half a tile has been visible for 1 s.
const VISIBLE_MS = 1000;

/** Link for one creative: our own relay, never the network's click_url. */
export function serveClickHref(creative) {
  const params = new URLSearchParams({ t: creative.click_token });
  if (creative.click_fallback) params.set('s', creative.click_fallback);
  return `/go?${params.toString()}`;
}

/** Fires each tile's data-ot-imp URL once, when the tile counts as seen. */
function createImpressionObserver() {
  const timers = new Map();
  const fired = new Set();
  return new IntersectionObserver(
    entries => {
      entries.forEach(({ target, intersectionRatio }) => {
        const url = target.dataset.otImp;
        clearTimeout(timers.get(target));
        if (intersectionRatio < 0.5) return;
        timers.set(
          target,
          setTimeout(() => {
            if (!target.isConnected || fired.has(url)) return;
            fired.add(url);
            new window.Image().src = url;
          }, VISIBLE_MS)
        );
      });
    },
    { threshold: 0.5 }
  );
}

/**
 * OnlyTraffic serve creatives for this page view: null while loading, then a
 * list (empty when there is nothing for this visitor). They are fetched from
 * the browser because the pages are cached and the creatives are personal.
 * Put `tileRef` on each tile that has a `data-ot-imp` impression URL.
 */
export function useServeCreatives(count) {
  const [creatives, setCreatives] = useState(null);
  const observer = useRef(null);

  useEffect(() => {
    const abort = new AbortController();
    fetch(`/api/ot-serve?n=${count}&page=${encodeURIComponent(window.location.href)}`, {
      cache: 'no-store',
      signal: abort.signal,
    })
      .then(res => (res.ok ? res.json() : null))
      .then(json => setCreatives(Array.isArray(json?.creatives) ? json.creatives.slice(0, count) : []))
      .catch(() => {
        if (!abort.signal.aborted) setCreatives([]);
      });
    return () => abort.abort();
  }, [count]);

  useEffect(() => () => observer.current?.disconnect(), []);

  const tileRef = useCallback(el => {
    if (!el?.dataset.otImp) return;
    observer.current ??= createImpressionObserver();
    observer.current.observe(el);
  }, []);

  return { creatives, tileRef };
}
