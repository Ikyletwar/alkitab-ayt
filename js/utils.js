/* Helpers DOM dan string. Tidak bergantung pada modul lain. */

export const $ = (sel, root = document) => root.querySelector(sel);

export function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

export function escRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function norm(s) {
  return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

// Seperti norm(), tetapi mempertahankan pemisah referensi ':', '.', dan '-'.
export function refText(s) {
  return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9:.\- ]+/g, ' ').replace(/\s+/g, ' ').trim();
}

export function reduced() {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function idle(fn) {
  if ('requestIdleCallback' in window) requestIdleCallback(fn, { timeout: 2500 });
  else setTimeout(fn, 400);
}

let liveEl = null;
let toastEl = null;
let toastTimer = 0;

export function announce(msg) {
  liveEl ||= $('#live');
  if (liveEl) liveEl.textContent = msg;
}

export function toast(msg) {
  toastEl ||= $('#toast');
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1900);
  announce(msg);
}

export function openDialog(sel) {
  const d = $(sel);
  if (d && !d.open) d.showModal();
}

export function closeNav() {
  document.body.classList.remove('nav-open');
  $('#nav-toggle')?.setAttribute('aria-expanded', 'false');
}

export function markCurrentBook(activeBook) {
  document.querySelectorAll('.book-chip').forEach(btn => {
    if (activeBook && btn.dataset.id === activeBook) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  });
}

let scrollCleanup = null;

export function setScrollCleanup(fn) {
  clearScroll();
  scrollCleanup = fn;
}

export function clearScroll() {
  if (scrollCleanup) {
    scrollCleanup();
    scrollCleanup = null;
  }
}
