import { useCallback, useEffect, useState } from 'react';

export function readStore(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStore(key: string, value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    /* storage unavailable: keep going without memory */
  }
}

export const KEYS = { role: 'pc.role' };

export interface Route {
  name: string;
  params: URLSearchParams;
}

export function parseHash(hash: string): Route {
  const h = hash.replace(/^#/, '');
  const [name, query] = h.split('?');
  return { name: name || '', params: new URLSearchParams(query || '') };
}

export function buildHash(name: string, params?: Record<string, string | undefined | null>): string {
  const q = new URLSearchParams();
  if (params) for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') q.set(k, v);
  const qs = q.toString();
  return `#${name}${qs ? `?${qs}` : ''}`;
}

export function go(name: string, params?: Record<string, string | undefined | null>): void {
  const next = buildHash(name, params);
  if (window.location.hash === next) {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    window.location.hash = next;
  }
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const on = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

export function useReducedMotion(): boolean {
  const q = '(prefers-reduced-motion: reduce)';
  const [r, setR] = useState(() => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(q).matches : false));
  useEffect(() => {
    if (!window.matchMedia) return;
    const m = window.matchMedia(q);
    const on = () => setR(m.matches);
    m.addEventListener?.('change', on);
    return () => m.removeEventListener?.('change', on);
  }, []);
  return r;
}

export function useStoredFlag(key: string, initial = false): [boolean, (v: boolean) => void] {
  const [v, setV] = useState(() => {
    const s = readStore(key);
    return s === null ? initial : s === '1';
  });
  const set = useCallback(
    (nv: boolean) => {
      setV(nv);
      writeStore(key, nv ? '1' : '0');
    },
    [key],
  );
  return [v, set];
}

export function useMediaQuery(q: string): boolean {
  const [m, setM] = useState(() => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(q).matches : false));
  useEffect(() => {
    if (!window.matchMedia) return;
    const mm = window.matchMedia(q);
    const on = () => setM(mm.matches);
    on();
    mm.addEventListener?.('change', on);
    return () => mm.removeEventListener?.('change', on);
  }, [q]);
  return m;
}

export function cx(...c: (string | false | null | undefined)[]): string {
  return c.filter(Boolean).join(' ');
}

/** Horizontal swipe on touch screens. Ignores mostly vertical drags so page scroll keeps working. */
export function useSwipe(ref: { current: HTMLElement | null }, onLeft: () => void, onRight: () => void): void {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let x0 = 0;
    let y0 = 0;
    let t0 = 0;
    const start = (e: TouchEvent) => {
      x0 = e.touches[0].clientX;
      y0 = e.touches[0].clientY;
      t0 = Date.now();
    };
    const end = (e: TouchEvent) => {
      const dx = e.changedTouches[0].clientX - x0;
      const dy = e.changedTouches[0].clientY - y0;
      if (Date.now() - t0 > 800 || Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      if (dx < 0) onLeft();
      else onRight();
    };
    el.addEventListener('touchstart', start, { passive: true });
    el.addEventListener('touchend', end, { passive: true });
    return () => {
      el.removeEventListener('touchstart', start);
      el.removeEventListener('touchend', end);
    };
  }, [ref, onLeft, onRight]);
}
