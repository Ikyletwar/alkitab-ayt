/* Entry point: inisialisasi, routing, dan event global. */

import { THEMES } from './config.js';
import { $, announce, closeNav, openDialog, toast } from './utils.js';
import { bookmarks, byId, current, go, settings, setBookmarks, setCatalog } from './state.js';
import { fetchJSON } from './data.js';
import { applySettings, bindSettings, setSetting } from './settings.js';
import { bindNav, paintTestament, renderBookNav } from './nav.js';
import { bindSearch, openSearch } from './search.js';
import {
  renderBookmarks, renderBookOverview, renderHome, renderReader,
  syncMarks, toggleBookmark,
} from './views.js';

function parseRoute() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (!parts.length) return null;
  const m = byId.get(parts[0].toLowerCase());
  if (!m) return null;
  if (parts.length === 1) return { id: m[0], overview: true };
  const c = Math.min(Math.max(parseInt(parts[1], 10) || 1, 1), m[3].length);
  const v = Math.min(Math.max(parseInt(parts[2], 10) || 1, 1), m[3][c - 1]);
  return { id: m[0], c, v };
}

function route() {
  closeNav();
  const r = parseRoute();
  if (r && r.overview) renderBookOverview(r);
  else if (r) renderReader(r);
  else renderHome();
}

function bindDialogs() {
  document.querySelectorAll('[data-close]').forEach(btn => {
    btn.addEventListener('click', () => btn.closest('dialog').close());
  });
  document.querySelectorAll('dialog').forEach(d => {
    d.addEventListener('click', e => { if (e.target === d) d.close(); });
  });
}

function bindEvents() {
  const app = $('#app');
  app?.addEventListener('click', e => {
    const open = e.target.closest('[data-open]');
    if (open) { go(...open.dataset.open.split('/')); return; }
    const chip = e.target.closest('.home-chip');
    if (chip) { go(chip.dataset.id); return; }
    const num = e.target.closest('.vnum');
    if (num && current) toggleBookmark(current.id, current.c, Number(num.dataset.v));
  });

  $('#bm-open')?.addEventListener('click', () => { renderBookmarks(); openDialog('#bm-dialog'); });
  $('#settings-open')?.addEventListener('click', () => { applySettings(); openDialog('#settings-dialog'); });

  $('#bm-list')?.addEventListener('click', e => {
    const g = e.target.closest('[data-go]');
    if (g) {
      $('#bm-dialog').close();
      go(...g.dataset.go.split(':'));
      return;
    }
    const d = e.target.closest('[data-del]');
    if (d) {
      setBookmarks(bookmarks.filter(x => x !== d.dataset.del));
      renderBookmarks();
      syncMarks();
      toast('Tanda dihapus');
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeNav(); return; }
    const typing = (e.target instanceof Element && e.target.matches('input, textarea, [contenteditable]'))
      || document.querySelector('dialog[open]');
    if (typing || e.altKey || e.ctrlKey || e.metaKey || !current) return;
    const { id, c, v } = current;
    const m = byId.get(id);
    if (e.key === 'ArrowLeft' && c > 1) { e.preventDefault(); go(id, c - 1, 1); }
    else if (e.key === 'ArrowRight' && c < m[3].length) { e.preventDefault(); go(id, c + 1, 1); }
    else if (e.key === 'j' || e.key === 'k') {
      e.preventDefault();
      const max = m[3][c - 1];
      const next = v + (e.key === 'j' ? 1 : -1);
      if (next > max) go(id, c + 1, 1);
      else if (next < 1) go(id, c - 1, m[3][c - 2] || 1);
      else go(id, c, next);
    }
    else if (e.key === '/') { e.preventDefault(); openSearch(); }
    else if (e.key === 'b') { e.preventDefault(); toggleBookmark(id, c, v); }
    else if (e.key === 't') {
      e.preventDefault();
      const i = THEMES.findIndex(x => x[0] === settings.theme);
      const next = THEMES[(i + 1) % THEMES.length];
      setSetting('theme', next[0]);
      toast(`Tema: ${next[1]}`);
    }
    else if (e.key === '?') { e.preventDefault(); openDialog('#help-dialog'); }
  });

  addEventListener('hashchange', route);
  addEventListener('online', () => announce('Koneksi kembali tersedia'));
}

async function init() {
  applySettings();
  bindDialogs();
  bindNav();
  bindSettings();
  bindSearch();
  bindEvents();
  try {
    setCatalog(await fetchJSON('data/manifest.json'));
    paintTestament();
    renderBookNav();
    route();
  } catch (err) {
    console.error('BOOT', err);
    $('#app').innerHTML = `<div class="wrap"><div class="state"><h2>Daftar kitab tidak dapat dimuat</h2>
      <p>Periksa koneksi internet Anda, lalu coba lagi. Jika Anda membuka berkas langsung dari komputer, jalankan lewat server lokal.</p>
      <button class="btn btn-primary" type="button" id="boot-retry">Coba lagi</button></div></div>`;
    $('#boot-retry')?.addEventListener('click', () => location.reload());
    announce('Gagal memuat daftar kitab');
  }
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    if (/nosw/.test(location.search)) {
      navigator.serviceWorker.getRegistrations()
        .then(regs => Promise.all(regs.map(r => r.unregister())))
        .catch(() => {});
    } else {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }
}

init();
