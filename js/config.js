/* Konfigurasi statis. Satu sumber kebenaran untuk label, grup, dan lisensi. */

export const TESTAMENTS = [
  ['all', 'Semua'],
  ['0', 'Perjanjian Lama'],
  ['1', 'Perjanjian Baru'],
];

// Indeks mengikuti urutan kanonik manifest: 0-38 = PL, 39-65 = PB.
export const GROUPS = [
  ['Taurat', 0, 4, 0],
  ['Sejarah', 5, 16, 0],
  ['Puisi & Hikmat', 17, 21, 0],
  ['Nabi Besar', 22, 26, 0],
  ['Nabi Kecil', 27, 38, 0],
  ['Injil & Kisah', 39, 43, 1],
  ['Surat Paulus', 44, 56, 1],
  ['Surat Umum', 57, 64, 1],
  ['Wahyu', 65, 65, 1],
];

export const THEMES = [['auto', 'Ikuti sistem'], ['light', 'Terang'], ['sepia', 'Sepia'], ['dark', 'Gelap']];
export const SIZES = [[0, 'Kecil'], [1, 'Sedang'], [2, 'Besar']];
export const ALIGNS = [[0, 'Rata kiri'], [1, 'Rata kanan-kiri']];
export const FS = ['16px', '18px', '21px'];

export const LICENSE_URL = 'https://ayt.co/dev/license.php';
export const CREDIT = `Teks <em>Alkitab Yang Terbuka (AYT)</em> © YLSA-AYT 2011–2024 — CC BY-NC-SA, penggunaan non-komersial. <a href="${LICENSE_URL}" target="_blank" rel="noopener noreferrer">Keterangan hak cipta</a>.`;
