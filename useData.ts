import { useEffect, useState, useCallback, useRef } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { initialMatch, matchReducer, validMatch, type MatchAction } from './engine';
import { demo } from './demo';
import { fetchPublicPages } from './publicPages';
import { type Feed, parseFeed, fetchFeed, endpoint } from './feed';

export const standalone = !!(globalThis as { __ETN_STANDALONE__?: boolean }).__ETN_STANDALONE__;
export const pagesPreview = standalone && (globalThis as { __ETN_PAGES__?: boolean }).__ETN_PAGES__ === true;
async function loadGuest(signal: AbortSignal): Promise<Feed> {
  if (!pagesPreview) return parseFeed(await fetchPublicPages(signal));
  const result = await fetch('./etn.json', {
    credentials: 'omit',
    redirect: 'error',
    cache: 'no-store',
    signal,
    headers: { Accept: 'application/json' },
  });
  if (
    !result.ok ||
    result.redirected ||
    !/^application\/json\b/i.test(result.headers.get('content-type') || '')
  )
    throw new Error('Не удалось получить сводку ETN');
  const raw = await result.text();
  if (raw.length > 1024 * 1024) throw new Error('Слишком большой ответ ETN');
  return parseFeed(JSON.parse(raw));
}
export type Mode = 'demo' | 'guest' | 'public';
export const initialMode: Mode =
  !standalone && process.env.EXPO_PUBLIC_ETN_MODE === 'public' ? 'public' : 'demo';
const localKey = 'etn:training:1';

const empty: Feed = { version: 1, generatedAt: '', matches: [], tournaments: [], rankings: [] };

// Main is keyed by mode. Changing it abandons in-flight requests and never
// reuses demo IDs or local decisions in a guest or API session.
export function useData(mode: Mode) {
  const production = mode !== 'demo';
  const sourceKey = mode === 'guest' ? 'guest:etnrapira.com' : endpoint;
  const publicKey = 'etn:games:1:' + sourceKey;
  const cacheKey = 'etn:cache:1:' + sourceKey;
  const lastLoad = useRef(0);
  const [state, setState] = useState(initialMatch);
  const dispatch = (action: MatchAction) => setState((previous) => matchReducer(previous, action));
  const [stars, setStars] = useState<number[]>([]);
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState(true);
  const [data, setData] = useState(production ? empty : demo);
  const [busy, setBusy] = useState(production);
  const [error, setError] = useState(false);
  const current = useRef<AbortController | null>(null);
  const writes = useRef(Promise.resolve());
  const refresh = useCallback(async () => {
    if (!production) return;
    lastLoad.current = Date.now();
    current.current?.abort();
    const controller = new AbortController();
    current.current = controller;
    const timer = setTimeout(() => controller.abort(), 12000);
    setBusy(true);
    try {
      const next = mode === 'guest' ? await loadGuest(controller.signal) : await fetchFeed(controller.signal);
      if (current.current !== controller) return;
      if (controller.signal.aborted) throw new Error('Время ожидания истекло');
      setData(next);
      setError(false);
      AsyncStorage.setItem(cacheKey, JSON.stringify(next)).catch(() => setSaved(false));
    } catch {
      if (current.current === controller) setError(true);
    } finally {
      clearTimeout(timer);
      if (current.current === controller) setBusy(false);
    }
  }, [production, mode, cacheKey]);
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        if (production) {
          const cache = await AsyncStorage.getItem(cacheKey);
          if (cache && active) {
            try {
              const source = parseFeed(JSON.parse(cache));
              if (Date.now() - Date.parse(source.generatedAt) < 86400000) setData(source);
            } catch {}
          }
        }
        const raw = await AsyncStorage.getItem(production ? publicKey : localKey);
        if (raw && active) {
          const stored = JSON.parse(raw);
          if (Array.isArray(stored?.stars))
            setStars(stored.stars.filter((n: number) => Number.isSafeInteger(n) && n > 0).slice(0, 512));
          if (!production && validMatch(stored?.match)) setState(stored.match);
        }
      } catch {
        if (active) setSaved(false);
      } finally {
        if (active) {
          setReady(true);
          refresh();
        }
      }
    })();
    const subscription = production
      ? AppState.addEventListener('change', (status) => {
          if (status === 'active' && Date.now() - lastLoad.current > 60000) refresh();
        })
      : null;
    return () => {
      active = false;
      subscription?.remove();
      current.current?.abort();
      current.current = null;
    };
  }, [refresh, cacheKey, production, publicKey]);
  useEffect(() => {
    if (!ready || !saved) return;
    const payload = JSON.stringify(production ? { stars } : { stars, match: state });
    writes.current = writes.current
      .then(() => AsyncStorage.setItem(production ? publicKey : localKey, payload))
      .catch(() => setSaved(false));
  }, [ready, stars, state, saved, production, publicKey]);
  const toggleStar = (id: number) =>
    setStars((list) => (list.includes(id) ? list.filter((n) => n !== id) : [id, ...list].slice(0, 512)));
  return {
    ready,
    saved,
    state,
    dispatch,
    data,
    isDemo: !production,
    stars,
    toggleStar,
    refresh,
    busy,
    error,
  };
}
