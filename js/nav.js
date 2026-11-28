/* Drawer daftar kitab: filter, grup, dan switcher perjanjian. */

import { GROUPS, TESTAMENTS } from './config.js';
import { $, announce, closeNav, esc, markCurrentBook, norm } from './utils.js';
import { activeBook, activeTestament, books, go, setActiveTestament } from './state.js';
import { renderHome } from './views.js';

export function renderBookNav() {
  const q = norm($('#book-filter')?.value || '');
  const html = GROUPS.map(([label, a, b, t]) => {
    if (activeTestament !== 'all' && String(t) !== activeTestament) return '';
    let items = '';
    for (let i = a; i <= b; i++) {
      const m = books[i];
      if (!m) continue;
      if (q && !norm(m[1]).includes(q) && !norm(m[2]).includes(q)) continue;
      items += `<button class="book-chip" type="button" data-id="${m[0]}">${esc(m[1])} <span>${esc(m[2])}</span></button>`;
    }
    return items ? `<section class="nav-group"><h2>${label}</h2><div class="book-grid">${items}</div></section>` : '';
  }).join('');
  const box = $('#book-groups');
  if (box) box.innerHTML = html || '<p class="nav-empty">Kitab tidak ditemukan.</p>';
  markCurrentBook(activeBook);
}

export function paintTestament() {
  document.querySelectorAll('#testament-set button').forEach(btn => {
    btn.setAttribute('aria-pressed', String(btn.dataset.test === activeTestament));
  });
}

export function changeTestament(value) {
  if (!setActiveTestament(value)) return;
  paintTestament();
  renderBookNav();
  if (document.body.dataset.view === 'home') renderHome();
  const label = TESTAMENTS.find(t => t[0] === value)[1];
  announce(`Daftar kitab: ${label}`);
}

export function bindNav() {
  $('#nav-toggle')?.addEventListener('click', () => {
    const open = document.body.classList.toggle('nav-open');
    $('#nav-toggle').setAttribute('aria-expanded', String(open));
  });
  $('#nav-scrim')?.addEventListener('click', closeNav);
  $('#testament-set')?.addEventListener('click', e => {
    const b = e.target.closest('button[data-test]');
    if (b) changeTestament(b.dataset.test);
  });
  $('#book-filter')?.addEventListener('input', renderBookNav);
  $('#book-groups')?.addEventListener('click', e => {
    const btn = e.target.closest('button[data-id]');
    if (!btn) return;
    go(btn.dataset.id);
    closeNav();
  });
}
