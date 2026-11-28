/* Tampilan: tema, ukuran teks, perataan. */

import { ALIGNS, FS, SIZES, THEMES } from './config.js';
import { $, announce } from './utils.js';
import { save, settings } from './state.js';

export function applySettings() {
  if (settings.theme && settings.theme !== 'auto') document.documentElement.dataset.theme = settings.theme;
  else delete document.documentElement.dataset.theme;
  document.documentElement.style.setProperty('--reader-fs', FS[settings.fs] || FS[1]);
  if (settings.align) document.documentElement.dataset.align = 'justify';
  else delete document.documentElement.dataset.align;
  paintSegments();
}

export function paintSegments() {
  const groups = [
    ['theme-set', THEMES, 'theme'],
    ['fs-set', SIZES, 'fs'],
    ['align-set', ALIGNS, 'align'],
  ];
  for (const [target, options, key] of groups) {
    const el = $(`#${target}`);
    if (!el) continue;
    el.innerHTML = options.map(([val, label]) =>
      `<button type="button" data-key="${key}" data-val="${val}" aria-pressed="${settings[key] === val}">${label}</button>`
    ).join('');
  }
}

export function setSetting(key, value) {
  settings[key] = value;
  save('ayt:set', settings);
  applySettings();
  announce(`Pengaturan ${key} diperbarui`);
}

export function bindSettings() {
  $('#theme-set')?.addEventListener('click', e => {
    const b = e.target.closest('button[data-key]');
    if (b) setSetting(b.dataset.key, b.dataset.val);
  });
  $('#fs-set')?.addEventListener('click', e => {
    const b = e.target.closest('button[data-key]');
    if (b) setSetting(b.dataset.key, Number(b.dataset.val));
  });
  $('#align-set')?.addEventListener('click', e => {
    const b = e.target.closest('button[data-key]');
    if (b) setSetting(b.dataset.key, Number(b.dataset.val));
  });
}
