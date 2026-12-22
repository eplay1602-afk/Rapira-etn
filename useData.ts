import { useEffect, useState, useCallback, useRef } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { initialMatch, matchReducer, validMatch, type MatchAction } from './engine';
import { demo } from './demo';
import { type Feed, parseFeed, fetchFeed, endpoint } from './feed';

export const standalone = !!(globalThis as { __ETN_STANDALONE__?: boolean }).__ETN_STANDALONE__;
const production = !standalone && process.env.EXPO_PUBLIC_ETN_MODE === 'public';
const localKey = 'etn:training:1';
const publicKey = 'etn:games:1:' + endpoint;
const cacheKey = 'etn:cache:1:' + endpoint;
const empty: Feed = { version: 1, generatedAt: '', matches: [], tournaments: [], rankings: [] };

export function useData() {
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
    current.current?.abort();
    const controller = new AbortController();
    current.current = controller;
    const timer = setTimeout(() => controller.abort(), 12000);
    setBusy(true);
    try {
      const next = await fetchFeed(controller.signal);
      if (current.current !== controller || controller.signal.aborted) return;
      setData(next);
      setError(false);
      AsyncStorage.setItem(cacheKey, JSON.stringify(next)).catch(() => setSaved(false));
    } catch {
      if (current.current === controller) setError(true);
    } finally {
      clearTimeout(timer);
      if (current.current === controller) setBusy(false);
    }
  }, []);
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
          if (status === 'active') refresh();
        })
      : null;
    return () => {
      active = false;
      subscription?.remove();
      current.current?.abort();
      current.current = null;
    };
  }, [refresh]);
  useEffect(() => {
    if (!ready || !saved) return;
    const payload = JSON.stringify(production ? { stars } : { stars, match: state });
    writes.current = writes.current
      .then(() => AsyncStorage.setItem(production ? publicKey : localKey, payload))
      .catch(() => setSaved(false));
  }, [ready, stars, state, saved]);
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
