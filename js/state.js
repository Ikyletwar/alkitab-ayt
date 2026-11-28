/* State aplikasi dan akses localStorage. Satu tempat untuk data yang berubah. */

import { TESTAMENTS } from './config.js';

export function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) { return fallback; }
}

export function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) { /* private mode */ }
}

export let manifest = null;
export let books = [];
export let byId = new Map();

export let settings = read('ayt:set', { theme: 'auto', fs: 1, align: 0 });
export let activeTestament = read('ayt:test', 'all');
export let last = read('ayt:last', null);
export let bookmarks = read('ayt:bm', []);
if (!Array.isArray(bookmarks)) bookmarks = [];
if (!TESTAMENTS.some(t => t[0] === activeTestament)) activeTestament = 'all';

export let current = null;
export let activeBook = null;
export let routeToken = 0;

export function setCatalog(data) {
  manifest = data;
  books = data.b;
  byId = new Map(books.map(m => [m[0], m]));
}

export function setActiveTestament(value) {
  if (!TESTAMENTS.some(t => t[0] === value)) return false;
  activeTestament = value;
  save('ayt:test', value);
  return true;
}

export function setActiveBook(id) {
  activeBook = id;
}

export function setCurrent(value) {
  current = value;
}

export function setLast(value) {
  last = value;
  save('ayt:last', value);
}

export function setBookmarks(next) {
  bookmarks = next;
  save('ayt:bm', bookmarks);
}

export function nextRouteToken() {
  routeToken += 1;
  return routeToken;
}

export function currentRouteToken() {
  return routeToken;
}

export function metaOf(id) { return byId.get(id); }
export function refOf(id, c, v) { return `${id}:${c}:${v}`; }
export function labelOf(id, c, v) {
  const m = metaOf(id);
  return m ? `${m[1]} ${c}:${v}` : `${id} ${c}:${v}`;
}

export function visibleBooks() {
  return activeTestament === 'all'
    ? books
    : books.filter(m => String(m[4]) === activeTestament);
}

// Navigasi murni: tidak mengimpor router agar tidak terjadi dependency cycle.
// app.js mendengarkan hashchange dan melakukan render.
export function go(id, c, v, replace = false) {
  let hash = `#/${id}`;
  if (c != null) hash += `/${c}`;
  if (c != null && v != null) hash += `/${v}`;
  if (replace || location.hash === hash) {
    if (replace) history.replaceState(null, '', hash);
    window.dispatchEvent(new Event('hashchange'));
    return;
  }
  location.hash = hash;
}
