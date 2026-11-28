<div align="center">

# Firman — Alkitab AYT

[![Live](https://img.shields.io/badge/Live-GitHub%20Pages-0A84FF?style=for-the-badge&logo=github)](https://ikykletwar.github.io/alkitab-ayt/)
[![66 kitab](https://img.shields.io/badge/66%20kitab-Lengkap-FFBE5C?style=for-the-badge)](https://ikykletwar.github.io/alkitab-ayt/)
[![Statis](https://img.shields.io/badge/Vanilla%20JS-No%20framework-4ADED5?style=for-the-badge&logo=javascript)](./js)
[![Offline](https://img.shields.io/badge/Offline-Ready-7C5CFF?style=for-the-badge)](./sw.js)

**Repo:** `alkitab-ayt` · **Deskripsi:** Pembaca Alkitab AYT 66 kitab, statis, ultra-ringan, pencarian referensi + teks, dan bisa dibaca offline setelah dibuka sekali.

<a href="https://ikykletwar.github.io/alkitab-ayt/">
  <img src="assets/readme-hero.gif" alt="Animasi 66 kitab menyala bergantian, bilah progres, dan kartu Yohanes 3">
</a>

<p align="center">
  <b>Klik gambar di atas untuk membuka versi live.</b><br>
  Tanpa framework · tanpa build step · tanpa iklan · tanpa pelacakan.
</p>

</div>

---

<details open>
<summary><b>🎬 Demo interaktif — klik untuk membuka / menutup</b></summary>

<br>

<img src="assets/readme-demo.gif" alt="Animasi demo: home, pencarian Yohanes 3:16, reader dengan ayat tersorot, bookmark, lalu switcher Perjanjian Baru">

**Yang terlihat di demo:** ripple tombol cari → typewriter `Yohanes 3:16` → kartu referensi muncul → reader dengan sorotan ayat 16 → bookmark `★` → switcher PL/PB dan perubahan tema.

> Catatan jujur: GitHub menyanitasi `<script>` dan `<style>` di `README.md`, jadi “interaksi” README memakai `<details>`, tautan, dan checklist. Interaksi asli ada di aplikasi; efek visual memakai GIF/SVG lokal yang bisa direproduksi dari [`tools/make_readme_assets.py`](./tools/make_readme_assets.py). Versi SVG juga punya `prefers-reduced-motion`.

</details>

---

## ✨ Yang sudah jadi

- [x] **66 kitab lengkap** — 39 Perjanjian Lama + 27 Perjanjian Baru, 31.102 ayat.
- [x] **Klik kitab → daftar pasal dulu**, bukan langsung pasal 1.
- [x] **Pencarian pintar** — nama kitab, singkatan, referensi, rentang, dan teks ayat.
- [x] **Cakupan pencarian** — seluruh kitab, satu kitab, satu pasal, atau satu ayat.
- [x] **Lazy load per kitab** — 66 file JSON dimuat sesuai kebutuhan, bukan satu bundle besar.
- [x] **Offline setelah dibuka** — service worker menyimpan shell + kitab yang pernah dibaca.
- [x] **Tanda ayat, posisi terakhir, tema, ukuran teks, perataan** tersimpan di `localStorage`.
- [x] **Mobile-first** — 320px sampai desktop, target sentuh ≥ 44px, safe-area notch.
- [x] **Aksesibility** — semantic HTML, label, focus state, urutan heading, reduced-motion.
- [x] **Lighthouse** — accessibility `1`, best practices `1`, SEO `1`.
- [ ] Vote fitur berikutnya dengan mencentang kotak ini di GitHub 👇

<details>
<summary><b>🧭 Arsitektur modul — klik untuk melihat diagram + peta file</b></summary>

```mermaid
flowchart LR
  U[Pengguna] --> H[hash router<br>app.js]
  H --> S[state.js<br>localStorage]
  H --> V[views.js<br>home · pasal · reader]
  N[nav.js<br>drawer + switcher] --> V
  Q[search.js<br>parser + mesin cari] --> D
  S --> D[data.js<br>lazy fetch + retry]
  D --> J[(66 JSON per kitab)]
  X[sw.js<br>precache + cache dinamis] -.-> J
  C[config.js<br>token + lisensi] --> V
  C --> N
  T[utils.js<br>DOM + string] --> V
  T --> Q
```

| File | Tanggung jawab |
| --- | --- |
| [`index.html`](./index.html) | Shell aplikasi, dialog, switcher, atribusi. |
| [`styles.css`](./styles.css) | Token desain, layout, reader bar, reduced-motion. |
| [`js/app.js`](./js/app.js) | Init, routing, event global. |
| [`js/state.js`](./js/state.js) | State reaktif, `localStorage`, helper hash. |
| [`js/data.js`](./js/data.js) | Fetch retry, cache memory, prefetch kitab berikutnya. |
| [`js/views.js`](./js/views.js) | Render home, daftar pasal, reader, tanda ayat. |
| [`js/search.js`](./js/search.js) | Parser referensi + pencarian bertahap. |
| [`js/nav.js`](./js/nav.js) | Drawer kitab, filter, Semua / PL / PB. |
| [`js/settings.js`](./js/settings.js) | Tema, ukuran teks, perataan. |
| [`js/config.js`](./js/config.js) | Grup kitab, konstanta, atribusi lisensi. |
| [`js/utils.js`](./js/utils.js) | Helper DOM/string, toast, scroll cleanup. |
| [`sw.js`](./sw.js) | Cache `firman-v13`; semua modul ada di `SHELL`. |

</details>

<details>
<summary><b>🔎 Sintaks pencarian — klik untuk contoh lengkap</b></summary>

| Ketik di kolom cari | Hasil |
| --- | --- |
| `Kejadian` | Kartu kitab + cari “Kejadian” di seluruh kitab |
| `Kej 1:1` / `Kejadian 1:1` | Lompat langsung ke ayat |
| `Yohanes 3:16` | Lompat ke `#/yoh/3/16` |
| `1 Kor 13` / `1kor 13:4` | Referensi kitab bernomor |
| `Kejadian 1:1-5` | Kartu rentang ayat |
| `Mazmur 1-3` | Kartu rentang pasal |
| `kejadian 1 terang` | Cari “terang” **hanya** di Kejadian pasal 1 |
| `kejadian terang` | Cari “terang” di seluruh Kejadian |
| `kasih Tuhan` | Cari lintas 66 kitab dengan highlight |

Contoh di kolom cari bisa langsung diklik. Pencarian berjalan bertahap dan dibatasi 60 ayat agar UI tetap responsif.

</details>

<details>
<summary><b>⌨️ Shortcut keyboard — klik untuk daftar lengkap</b></summary>

| Tombol | Aksi |
| --- | --- |
| <kbd>←</kbd> / <kbd>→</kbd> | Pasal sebelumnya / berikutnya |
| <kbd>j</kbd> / <kbd>k</kbd> | Ayat berikutnya / sebelumnya |
| <kbd>/</kbd> | Buka pencarian |
| <kbd>b</kbd> | Tandai / hapus tanda ayat aktif |
| <kbd>t</kbd> | Putar tema: auto → terang → sepia → gelap |
| <kbd>?</kbd> | Bantuan |
| <kbd>Esc</kbd> | Tutup drawer / dialog |

Tombol nomor ayat juga bisa diklik untuk menandai. Di reader mobile, tombol pasal pindah ke bawah layar (zona jempol) dengan `safe-area-inset`.

</details>

---

## 🚀 Jalankan lokal

```bash
git clone https://github.com/Ikyletwar/alkitab-ayt.git
cd alkitab-ayt
python3 -m http.server 8000 --bind 127.0.0.1
```

Buka <http://127.0.0.1:8000>. Tambahkan `?nosw` untuk menonaktifkan service worker saat debugging: <http://127.0.0.1:8000/?nosw>.

> Perlu server lokal karena ES module dan service worker tidak bekerja dari `file://`. GitHub Pages sudah menyediakannya otomatis.

---

<details>
<summary><b>🧪 Bukti verifikasi — klik untuk detail</b></summary>

```text
OK: 66 kitab (39 PL + 27 PB), 31102 ayat
Ukuran: 4,736,381 B raw / 1,357,730 B gzip
node --input-type=module --check < js/*.js   → OK
node --check sw.js                            → OK
python3 tools/check_data.py                   → OK
```

- Responsive di `390px`, `320px`, `768px`: `scrollWidth === innerWidth`, tanpa overflow horizontal.
- Pencarian teruji: referensi, kitab bernomor, rentang, cakupan per pasal/kitab, dan empty state.
- Reader PB teruji: `#/yoh/3/16` memuat 36 ayat.
- Bookmark, tema, dan shortcut `j` tersimpan / bekerja.
- Console error: `[]` pada suite utama.
- SW: `keys=["firman-v13"]`, 14 entri shell, `yohCached=true`, `controller=true`.
- Lighthouse: accessibility `1`, best practices `1`, SEO `1`, failures `[]`.

**Belum diuji:** simulasi offline penuh, skor performance Lighthouse, dan uji pembaca layar nyata.

</details>

<details>
<summary><b>🛠 Regenerasi data & aset README — klik untuk perintah</b></summary>

Data Alkitab:

```bash
curl -fL -o /tmp/ayt-json.zip https://download.sabda.org/data/ayt/text/ayt-json.zip
python3 -c "import zipfile; zipfile.ZipFile('/tmp/ayt-json.zip').extractall('/tmp/ayt')"
python3 tools/build_data.py /tmp/ayt/json/ayt.json
python3 tools/check_data.py
```

Jika data atau modul berubah, naikkan `CACHE` di [`sw.js`](./sw.js) agar pengunjung mendapat versi baru.

Aset animasi README (dev-only, butuh Pillow):

```bash
python3 tools/make_readme_assets.py
```

Menghasilkan `assets/readme-hero.gif`, `assets/readme-demo.gif`, dan `assets/readme-hero.svg`. Tidak ada dependency ini di runtime aplikasi.

</details>

<details>
<summary><b>📜 Lisensi & atribusi — klik untuk detail</b></summary>

Teks **Alkitab Yang Terbuka (AYT)** © YLSA-AYT 2011–2024 — CC BY-NC-SA, penggunaan non-komersial.

- Keterangan hak cipta: <https://ayt.co/dev/license.php>
- Dataset: <https://github.com/sabdacode/ayt> · <https://ayt.co/datasets>
- Atribusi ini wajib muncul di UI aplikasi dan sudah tampil di home/reader/pengaturan.

Terjemahan **TB** sengaja tidak dipakai karena pembatasan penggandaan penuh/basis data dari LAI: <https://www.alkitab.or.id/tentang-kami/penggunaan-teks>.

Kode aplikasi: bebas dipakai untuk pembacaan pribadi dan pengembangan non-komersial selama atribusi teks AYT tetap terjaga.

</details>

---

<div align="center">

**Firman — Alkitab AYT** · `alkitab-ayt` · <https://ikykletwar.github.io/alkitab-ayt/>

<sub>Dibuat dengan vanilla HTML/CSS/JS. Tanpa framework. Tanpa build step. Tanpa iklan.</sub>

</div>
