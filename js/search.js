/* Pencarian: referensi, nama kitab, dan teks dengan cakupan opsional. */

import { $, esc, escRe, norm, openDialog, refText } from './utils.js';
import { books, go, labelOf } from './state.js';
import { loadBook } from './data.js';

let searchToken = 0;

export function openSearch() {
  openDialog('#search-dialog');
  $('#q')?.focus();
}

function snippet(text, tokens) {
  const i = text.toLowerCase().indexOf(tokens[0]);
  const start = Math.max(0, (i < 0 ? 0 : i) - 36);
  const slice = text.slice(start, start + 150);
  let out = esc((start ? '…' : '') + slice + (text.length > start + 150 ? '…' : ''));
  const re = new RegExp(`(${tokens.map(escRe).join('|')})`, 'gi');
  return out.replace(re, '<mark>$1</mark>');
}

function aliasesOf(m) {
  const abbr = norm(m[2]).replace(/\s+/g, '');
  const spaced = abbr.replace(/^(\d+)([a-z])/, '$1 $2');
  return [norm(m[1]), spaced, abbr];
}

function findBooks(qn) {
  const flat = qn.replace(/\s+/g, '');
  const out = [];
  for (const m of books) {
    const aliases = aliasesOf(m);
    const name = aliases[0];
    const abbr = aliases[aliases.length - 1];
    const hit = name === qn
      || name.startsWith(`${qn} `)
      || name.includes(` ${qn} `)
      || name.split(' ').some(t => t.length > 1 && t.startsWith(qn))
      || qn.startsWith(`${name} `)
      || abbr === flat
      || abbr.startsWith(flat)
      || qn.startsWith(`${abbr} `);
    if (hit) out.push(m);
  }
  return out;
}

function parseLead(query) {
  const qr = refText(query);
  for (const m of books) {
    const keys = [...new Set(aliasesOf(m))].sort((a, b) => b.length - a.length);
    for (const key of keys) {
      if (!qr.startsWith(`${key} `)) continue;
      let tail = qr.slice(key.length + 1).trim();
      let c = null, v = null, endC = null, endV = null;
      const mm = tail.match(/^(\d+)(?:\s*[:.\s]\s*(\d+))?(?:\s*-\s*(?:(\d+)\s*)?(?:\s*[:.]\s*(\d+))?)?/);
      if (mm) {
        c = Math.min(Math.max(Number(mm[1]), 1), m[3].length);
        if (mm[2]) v = Math.min(Math.max(Number(mm[2]), 1), m[3][c - 1]);
        if (mm[2] && (mm[3] || mm[4])) endV = Math.min(Math.max(Number(mm[3] || mm[4]), 1), m[3][c - 1]);
        if (!mm[2] && (mm[3] || mm[4])) endC = Math.min(Math.max(Number(mm[3] || mm[4]), 1), m[3].length);
        tail = tail.slice(mm[0].length).trim();
      }
      const am = tail.match(/^ayat\s+(\d+)/);
      if (am) {
        if (c == null) c = 1;
        v = Math.min(Math.max(Number(am[1]), 1), m[3][c - 1]);
        tail = tail.slice(am[0].length).trim();
      }
      return { book: m, c, v, endC, endV, tail };
    }
  }
  return null;
}

function refFromLead(lead) {
  if (!lead || lead.c == null || lead.tail) return null;
  const b = lead.book;
  let label = `${b[1]} ${lead.c}`;
  if (lead.endC) label = `${b[1]} ${lead.c}–${lead.endC}`;
  else if (lead.v != null) label = `${b[1]} ${lead.c}:${lead.v}${lead.endV ? `–${lead.endV}` : ''}`;
  return { id: b[0], c: lead.c, v: lead.v || 1, label, endC: lead.endC, endV: lead.endV };
}

function paintQuick(foundBooks, ref) {
  const parts = [];
  if (ref) parts.push(`<button class="quick-item quick-ref" type="button" data-ref="${ref.id}:${ref.c}:${ref.v}">
    <span class="quick-k">Referensi</span><strong>${esc(ref.label)}</strong><small>${ref.endC || ref.endV ? 'Buka dari awal rentang' : 'Buka langsung'}</small></button>`);
  foundBooks.slice(0, 8).forEach(m => parts.push(`<button class="quick-item" type="button" data-book="${m[0]}">
    <span class="quick-k">Kitab</span><strong>${esc(m[1])}</strong><small>${m[3].length} pasal · ${esc(m[2])}</small></button>`));
  $('#quick').innerHTML = parts.join('');
}

function paintResults(items) {
  $('#results').innerHTML = items.map(r => `
    <button class="result" type="button" data-id="${r.id}" data-c="${r.c}" data-v="${r.v}">
      <strong>${esc(labelOf(r.id, r.c, r.v))}</strong><span>${snippet(r.text, r.tokens)}</span>
    </button>`).join('');
}

export async function runSearch(query) {
  const id = ++searchToken;
  const status = $('#search-status');
  const qn = norm(query);
  const tokens = [...new Set(qn.split(' ').filter(t => t.length > 1))];
  const examples = $('#search-examples');
  if (examples) examples.hidden = tokens.length > 0;
  $('#results').innerHTML = '';
  paintQuick([], null);
  if (!tokens.length) {
    status.textContent = 'Ketik minimal dua karakter, atau pilih contoh di atas.';
    return;
  }

  const lead = parseLead(query);
  const ref = refFromLead(lead);
  const foundBooks = ref ? [] : (lead ? [lead.book] : findBooks(qn));
  paintQuick(foundBooks, ref);
  if (ref) {
    status.textContent = `Referensi ditemukan: ${ref.label}.`;
    return;
  }

  const bookWords = m => new Set([
    ...norm(m[1]).split(' '), ...norm(m[2]).split(' '), norm(m[2]).replace(/\s+/g, ''),
  ].filter(Boolean));
  let searchTokens = tokens;
  let ids = books.map(b => b[0]);
  let scopeChapter = null, scopeVerse = null, scopeLabel = '';

  if (lead) {
    const words = bookWords(lead.book);
    const rest = norm(lead.tail).split(' ').filter(t => t.length > 1 && t !== 'ayat' && !words.has(t));
    if (!rest.length) {
      status.textContent = `Pilih pasal atau tambahkan kata kunci, misalnya “${lead.book[2]} ${lead.c || 1} kasih”.`;
      return;
    }
    searchTokens = rest;
    ids = [lead.book[0]];
    scopeChapter = lead.c;
    scopeVerse = lead.v;
    scopeLabel = lead.c
      ? `${lead.book[1]} ${lead.c}${lead.v ? `:${lead.v}` : ''}`
      : lead.book[1];
    status.textContent = `Mencari “${rest.join(' ')}” di ${scopeLabel}…`;
  } else if (foundBooks.length === 1) {
    const words = bookWords(foundBooks[0]);
    const rest = tokens.filter(t => !words.has(t));
    if (!rest.length) {
      status.textContent = `Kitab ditemukan: ${foundBooks[0][1]}. Buka daftar pasal atau tambahkan kata kunci, misalnya “${foundBooks[0][2]} kasih”.`;
      return;
    }
    searchTokens = rest;
    ids = [foundBooks[0][0]];
    scopeLabel = foundBooks[0][1];
    status.textContent = `Mencari “${rest.join(' ')}” di ${scopeLabel}…`;
  } else {
    status.textContent = 'Mencari di seluruh kitab…';
  }

  const found = [];
  let cursor = 0;
  async function worker() {
    while (cursor < ids.length && id === searchToken && found.length < 60) {
      const bid = ids[cursor++];
      let data;
      try { data = await loadBook(bid); } catch (_) { continue; }
      if (id !== searchToken) return;
      const chs = data.c;
      for (let ci = 0; ci < chs.length && found.length < 60; ci++) {
        if (scopeChapter && ci + 1 !== scopeChapter) continue;
        for (let vi = 0; vi < chs[ci].length && found.length < 60; vi++) {
          if (scopeVerse && vi + 1 !== scopeVerse) continue;
          const raw = chs[ci][vi];
          const text = Array.isArray(raw) ? raw[1] : raw;
          if (searchTokens.every(t => norm(text).includes(t))) {
            found.push({ id: bid, c: ci + 1, v: vi + 1, text, tokens: searchTokens });
          }
        }
      }
      paintResults(found);
      await new Promise(r => setTimeout(r, 0));
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  if (id !== searchToken) return;
  const prefix = scopeLabel ? `di ${scopeLabel}: ` : '';
  const count = found.length >= 60 ? 'Menampilkan 60 ayat pertama' : `${found.length} ayat ditemukan`;
  status.textContent = found.length
    ? `${prefix}${count}.`
    : `Tidak ada ayat ${prefix ? prefix.replace(': ', ' ') : ''}untuk “${searchTokens.join(' ')}”. Coba kata lain atau perluas pencarian.`;
}

export function bindSearch() {
  $('#search-open')?.addEventListener('click', openSearch);
  $('#search-examples')?.addEventListener('click', e => {
    const b = e.target.closest('[data-fill]');
    if (!b) return;
    const q = $('#q');
    q.value = b.dataset.fill;
    q.focus();
    q.dispatchEvent(new Event('input', { bubbles: true }));
  });
  let debounce = 0;
  $('#q')?.addEventListener('input', e => {
    clearTimeout(debounce);
    const value = e.target.value;
    debounce = setTimeout(() => runSearch(value), 140);
  });
  $('#quick')?.addEventListener('click', e => {
    const ref = e.target.closest('[data-ref]');
    if (ref) { $('#search-dialog').close(); go(...ref.dataset.ref.split(':')); return; }
    const book = e.target.closest('[data-book]');
    if (book) { $('#search-dialog').close(); go(book.dataset.book); }
  });
  $('#results')?.addEventListener('click', e => {
    const r = e.target.closest('.result[data-id]');
    if (r) { $('#search-dialog').close(); go(r.dataset.id, Number(r.dataset.c), Number(r.dataset.v)); }
  });
}
