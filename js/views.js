/* Render halaman: home, daftar pasal, reader, dan daftar tanda. */

import { CREDIT } from './config.js';
import {
  $, announce, clearScroll, esc, markCurrentBook, openDialog, reduced,
  setScrollCleanup, toast,
} from './utils.js';
import {
  bookmarks, current, currentRouteToken, go, labelOf, last, metaOf,
  nextRouteToken, refOf, setActiveBook, setBookmarks, setCurrent, setLast, visibleBooks,
} from './state.js';
import { loadBook, prefetchNext } from './data.js';
import { openSearch } from './search.js';

export function renderHome() {
  const app = $('#app');
  nextRouteToken();
  clearScroll();
  document.body.dataset.view = 'home';
  setCurrent(null);
  setActiveBook(null);
  markCurrentBook(null);

  const resume = last && metaOf(last.id)
    ? `<button class="resume-card" type="button" data-open="${last.id}/${last.c}/${last.v}">
         <small>Lanjutkan membaca</small><strong>${esc(labelOf(last.id, last.c, last.v))}</strong>
       </button>`
    : '';
  const list = visibleBooks();
  const chips = list.map((m, i) => `
    <button class="home-chip" type="button" data-id="${m[0]}" ${i >= 8 ? 'data-more hidden' : ''}>${esc(m[1])}<small>${m[3].length} pasal · ${esc(m[2])}</small></button>
  `).join('');

  app.innerHTML = `
    <div class="wrap">
      <section class="hero">
        <p class="eyebrow">Alkitab · Lama + Baru</p>
        <h1>Firman yang<br>selalu dekat.</h1>
        <p class="lead">Baca 66 kitab tanpa unduhan berat. Pilih Perjanjian Lama atau Baru; teks disimpan di perangkat setelah dibuka sekali, sehingga lancar dan tetap bisa dibaca saat offline.</p>
        <div class="actions">
          <button class="btn btn-primary" type="button" data-open="kej/1/1">Mulai dari Kejadian</button>
          <button class="btn btn-ghost" type="button" id="home-search">Cari ayat</button>
        </div>
      </section>
      ${resume ? `<h2 class="section-title">Terakhir dibaca</h2>${resume}` : ''}
      <h2 class="section-title">Akses cepat</h2>
      <div class="home-grid">${chips}</div>
      <button class="text-btn more-books" id="more-books" type="button" aria-expanded="false">Lihat ${list.length - 8} kitab lainnya</button>
      <footer class="site-foot">${CREDIT} Dibuat untuk pembacaan pribadi.</footer>
    </div>`;

  $('#home-search')?.addEventListener('click', () => openSearch());
  $('#more-books')?.addEventListener('click', e => {
    const rest = [...document.querySelectorAll('.home-chip[data-more]')];
    const show = rest.some(b => b.hidden);
    rest.forEach(b => { b.hidden = !show; });
    e.currentTarget.setAttribute('aria-expanded', String(show));
    e.currentTarget.textContent = show ? 'Sembunyikan kitab lainnya' : `Lihat ${rest.length} kitab lainnya`;
  });
}

function skeleton(n) {
  return `<div class="skeleton" aria-hidden="true">${Array.from({ length: Math.min(n, 14) }, () => '<div class="sk"></div>').join('')}</div>`;
}

function readerBar(m, c, chapters) {
  return `<div class="reader-bar">
    <div class="reader-track" aria-hidden="true"><span id="read-progress"></span></div>
    <button class="icon-btn" type="button" data-step="-1" aria-label="Pasal sebelumnya" ${c <= 1 ? 'disabled' : ''}>←</button>
    <h1 class="reader-heading">
      <button class="reader-title" type="button" id="chapter-open" aria-label="${esc(m[1])} ${c}. Pilih pasal lain">${esc(m[1])} ${c}
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>
      </button>
    </h1>
    <button class="icon-btn" type="button" data-step="1" aria-label="Pasal berikutnya" ${c >= chapters ? 'disabled' : ''}>→</button>
  </div>`;
}

function chapterCards(m, data, expanded) {
  return m[3].map((count, i) => {
    const raw = data && data.c[i] && data.c[i][0];
    const text = raw ? (Array.isArray(raw) ? raw[1] : raw) : '';
    const preview = text
      ? esc(text.length > 88 ? `${text.slice(0, 88)}…` : text)
      : '<span class="ov-loading">Memuat teks…</span>';
    const open = expanded.has(i + 1);
    return `<section class="chapter-card">
      <div class="chapter-row">
        <button class="chapter-main" type="button" data-c="${i + 1}" aria-label="Baca pasal ${i + 1}, ${count} ayat">
          <strong>${i + 1}</strong><span>${count} ayat</span><em>${preview}</em>
        </button>
        <button class="chapter-expand" type="button" data-toggle="${i + 1}"
          aria-label="Pilih ayat pasal ${i + 1}" aria-expanded="${open}" aria-controls="ovv-${i + 1}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>
        </button>
      </div>
      <div class="verse-picker" id="ovv-${i + 1}" ${open ? '' : 'hidden'}></div>
    </section>`;
  }).join('');
}

export async function renderBookOverview(route) {
  const token = nextRouteToken();
  clearScroll();
  document.body.dataset.view = 'book';
  const m = metaOf(route.id);
  if (!m) return renderHome();
  setCurrent(null);
  setActiveBook(m[0]);
  markCurrentBook(m[0]);

  const expanded = new Set();
  const wrap = document.createElement('div');
  wrap.className = 'wrap';
  wrap.innerHTML = `
    <div class="reader-bar">
      <button class="icon-btn" id="ov-home" type="button" aria-label="Kembali ke daftar kitab">←</button>
      <h1 class="ov-title">${esc(m[1])}</h1>
      <button class="btn btn-ghost ov-read" type="button" data-c="1">Baca dari awal</button>
    </div>
    <p class="overview-lead">Pilih pasal untuk dibaca. Buka <strong>Pilih ayat</strong> pada sebuah pasal untuk melompat langsung ke ayat tertentu.</p>
    <div id="chapter-list" class="chapter-list">${chapterCards(m, null, expanded)}</div>`;
  $('#app').replaceChildren(wrap);

  $('#ov-home', wrap).addEventListener('click', () => { location.hash = '#/'; });
  $('.ov-read', wrap).addEventListener('click', () => go(m[0], 1, 1));

  const list = $('#chapter-list', wrap);
  function fillPicker(c) {
    const box = $(`#ovv-${c}`, wrap);
    if (!box || box.childElementCount) return;
    box.innerHTML = Array.from({ length: m[3][c - 1] }, (_, i) =>
      `<button type="button" data-c="${c}" data-v="${i + 1}" aria-label="Ayat ${i + 1}">${i + 1}</button>`
    ).join('');
  }
  list.addEventListener('click', e => {
    const main = e.target.closest('.chapter-main');
    if (main) { go(m[0], Number(main.dataset.c), 1); return; }
    const toggle = e.target.closest('.chapter-expand');
    if (toggle) {
      const c = Number(toggle.dataset.toggle);
      const willOpen = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(willOpen));
      $(`#ovv-${c}`, wrap).hidden = !willOpen;
      if (willOpen) { expanded.add(c); fillPicker(c); }
      else expanded.delete(c);
      return;
    }
    const verse = e.target.closest('.verse-picker button');
    if (verse) go(m[0], Number(verse.dataset.c), Number(verse.dataset.v));
  });

  try {
    const data = await loadBook(m[0]);
    if (token !== currentRouteToken()) return;
    list.innerHTML = chapterCards(m, data, expanded);
    expanded.forEach(c => fillPicker(c));
    announce(`${m[1]}: ${m[3].length} pasal siap dipilih`);
  } catch (_) {
    if (token !== currentRouteToken()) return;
    const state = document.createElement('div');
    state.className = 'state';
    state.innerHTML = `<h2>Daftar ayat tidak dapat dimuat</h2>
      <p>${navigator.onLine ? 'Permintaan gagal. Periksa koneksi, lalu coba lagi.' : 'Anda sedang offline dan kitab ini belum tersimpan di perangkat.'}</p>
      <button class="btn btn-primary" type="button" id="ov-retry">Coba lagi</button>`;
    list.replaceWith(state);
    $('#ov-retry', state).addEventListener('click', () => { announce('Memuat ulang'); renderBookOverview(route); });
    announce('Gagal memuat daftar ayat');
  }
}

export async function renderReader(route) {
  const token = nextRouteToken();
  clearScroll();
  document.body.dataset.view = 'reader';
  const m = metaOf(route.id);
  if (!m) return renderHome();
  const c = Math.min(route.c, m[3].length);
  const v = Math.min(route.v, m[3][c - 1]);
  setCurrent({ id: route.id, c, v });
  setActiveBook(route.id);
  markCurrentBook(route.id);

  const wrap = document.createElement('div');
  wrap.className = 'wrap';
  wrap.innerHTML = readerBar(m, c, m[3].length) + skeleton(m[3][c - 1]);
  $('#app').replaceChildren(wrap);

  wrap.querySelectorAll('[data-step]').forEach(btn => {
    btn.addEventListener('click', () => go(current.id, current.c + Number(btn.dataset.step), 1));
  });
  $('#chapter-open', wrap).addEventListener('click', () => openChapters(m));

  try {
    const data = await loadBook(route.id);
    if (token !== currentRouteToken()) return;
    const chapter = data.c[c - 1] || [];
    const article = document.createElement('article');
    article.className = 'passage';
    article.setAttribute('aria-label', `${m[1]} pasal ${c}`);
    const frag = document.createDocumentFragment();
    chapter.forEach((raw, i) => {
      const p = document.createElement('p');
      p.className = 'verse';
      p.id = `v${i + 1}`;
      const num = document.createElement('button');
      num.type = 'button';
      num.className = 'vnum';
      num.dataset.v = String(i + 1);
      num.textContent = String(i + 1);
      num.setAttribute('aria-label', `Ayat ${i + 1}, tandai ayat ini`);
      const text = document.createElement('span');
      text.className = 'vt';
      if (Array.isArray(raw)) {
        const head = document.createElement('span');
        head.className = 'vhead';
        head.textContent = raw[0];
        text.append(head, document.createTextNode(raw[1] || ''));
      } else {
        text.textContent = raw;
      }
      p.append(num, text);
      frag.append(p);
    });
    article.append(frag);
    wrap.querySelector('.skeleton').replaceWith(article);

    const f = document.createElement('footer');
    f.className = 'site-foot';
    f.innerHTML = CREDIT;
    article.after(f);

    watchReading(article, route, wrap, token, v);
    syncMarks();
    setLast({ id: route.id, c, v, ts: Date.now() });
    focusVerse(v);
    prefetchNext();
    announce(`${m[1]} pasal ${c} siap dibaca`);
  } catch (_) {
    if (token !== currentRouteToken()) return;
    const offline = !navigator.onLine;
    const state = document.createElement('div');
    state.className = 'state';
    state.innerHTML = `<h2>${offline ? 'Sedang offline' : 'Teks tidak dapat dimuat'}</h2>
      <p>${offline ? 'Kitab ini belum tersimpan di perangkat. Sambungkan kembali ke internet, lalu coba lagi.' : 'Permintaan gagal. Periksa koneksi Anda, lalu coba lagi.'}</p>
      <button class="btn btn-primary" type="button" id="retry">Coba lagi</button>
      <button class="btn btn-ghost" type="button" id="to-home">Pilih kitab lain</button>`;
    wrap.querySelector('.skeleton').replaceWith(state);
    $('#retry', state).addEventListener('click', () => { announce('Memuat ulang'); renderReader(route); });
    $('#to-home', state).addEventListener('click', () => { location.hash = '#/'; });
    announce('Gagal memuat teks');
  }
}

function watchReading(article, route, wrap, token, startVerse) {
  let ticking = false;
  let saveTimer = 0;
  let seen = startVerse;
  const progress = $('#read-progress', wrap);
  const bar = $('.reader-bar', wrap);
  const topbarH = $('.topbar')?.offsetHeight || 60;
  const barH = bar?.offsetHeight || 54;
  const barIsFixed = bar && getComputedStyle(bar).position === 'fixed';

  function update() {
    ticking = false;
    if (token !== currentRouteToken()) return;
    const items = article.children;
    const line = topbarH + (barIsFixed ? 0 : barH) + 24;
    let idx = 0;
    for (let i = 0; i < items.length; i++) {
      if (items[i].getBoundingClientRect().top <= line) idx = i;
      else break;
    }
    const v = idx + 1;
    if (v !== seen) {
      seen = v;
      const el = items[idx];
      if (el && !el.classList.contains('target')) {
        document.querySelectorAll('.verse.target', article).forEach(n => n.classList.remove('target'));
        el.classList.add('target');
      }
      setLast({ id: route.id, c: current.c, v, ts: Date.now() });
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        if (token === currentRouteToken()) setLast({ id: route.id, c: current.c, v, ts: Date.now() });
      }, 500);
    }
    if (progress) {
      const max = document.documentElement.scrollHeight - innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 1;
      progress.style.transform = `scaleX(${p})`;
    }
  }
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  setScrollCleanup(() => { removeEventListener('scroll', onScroll); clearTimeout(saveTimer); });
  addEventListener('scroll', onScroll, { passive: true });
  update();
}

export function focusVerse(v, smooth = false) {
  const el = document.getElementById(`v${v}`);
  if (!el) return;
  document.querySelectorAll('.verse.target').forEach(n => n.classList.remove('target'));
  el.classList.add('target');
  el.scrollIntoView({ block: 'start', behavior: smooth && !reduced() ? 'smooth' : 'auto' });
}

export function syncMarks() {
  if (!current) return;
  document.querySelectorAll('.verse').forEach(p => {
    const n = Number(p.id.slice(1));
    const marked = bookmarks.includes(refOf(current.id, current.c, n));
    p.classList.toggle('marked', marked);
    const num = $('.vnum', p);
    if (num) {
      num.setAttribute('aria-label', `Ayat ${n}, ${marked ? 'hapus tanda' : 'tandai'} ayat ini`);
      num.title = marked ? 'Hapus tanda ayat ini' : 'Tandai ayat ini';
    }
  });
}

export function toggleBookmark(id, c, v) {
  const ref = refOf(id, c, v);
  const i = bookmarks.indexOf(ref);
  if (i >= 0) {
    setBookmarks(bookmarks.filter(x => x !== ref));
    toast('Tanda dihapus');
  } else {
    setBookmarks([ref, ...bookmarks]);
    toast('Ayat ditandai');
  }
  syncMarks();
}

export function openChapters(m) {
  const grid = $('#chapter-grid');
  grid.innerHTML = m[3].map((_, i) =>
    `<button type="button" data-c="${i + 1}" aria-current="${current && current.c === i + 1}">${i + 1}</button>`
  ).join('');
  grid.onclick = e => {
    const b = e.target.closest('button[data-c]');
    if (!b) return;
    $('#chapter-dialog').close();
    go(m[0], Number(b.dataset.c), 1);
  };
  openDialog('#chapter-dialog');
}

export function renderBookmarks() {
  const box = $('#bm-list');
  if (!bookmarks.length) {
    box.innerHTML = `<div class="state"><h2>Belum ada ayat tersimpan</h2>
      <p>Buka sebuah ayat, lalu tekan nomornya atau tombol <kbd>b</kbd> untuk menyimpannya di sini.</p></div>`;
    return;
  }
  box.innerHTML = bookmarks.map(ref => {
    const [id, c, v] = ref.split(':');
    return `<div class="result-row">
      <button class="result" type="button" data-go="${ref}"><strong>${esc(labelOf(id, Number(c), Number(v)))}</strong><span>${esc(ref)}</span></button>
      <button class="icon-btn result-del" type="button" data-del="${ref}" aria-label="Hapus tanda ${esc(labelOf(id, Number(c), Number(v)))}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M9 7V5h6v2M7 7l1 13h8l1-13"/></svg>
      </button></div>`;
  }).join('');
}
