/* Lazy load dan cache data kitab. */

import { books, current } from './state.js';
import { idle } from './utils.js';

const parsed = new Map();
const pending = new Map();

export async function fetchJSON(url) {
  let lastError;
  for (let attempt = 0; attempt < 2; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 9000);
    try {
      const res = await fetch(url, { signal: ctrl.signal, cache: 'force-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      lastError = err;
      if (attempt === 0) await new Promise(r => setTimeout(r, 220));
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError;
}

export function loadBook(id) {
  if (parsed.has(id)) return Promise.resolve(parsed.get(id));
  if (pending.has(id)) return pending.get(id);
  const p = fetchJSON(`data/v1/books/${id}.json`).then(data => {
    parsed.set(id, data);
    return data;
  }).finally(() => pending.delete(id));
  pending.set(id, p);
  return p;
}

export function canPrefetch() {
  const con = navigator.connection;
  return navigator.onLine && !(con && (con.saveData || /^(slow-2g|2g)$/.test(con.effectiveType || '')));
}

export function prefetchNext() {
  if (!current || !canPrefetch()) return;
  const i = books.findIndex(b => b[0] === current.id);
  const next = books[i + 1];
  if (next && !parsed.has(next[0])) {
    idle(() => { if (canPrefetch()) loadBook(next[0]).catch(() => {}); });
  }
}
