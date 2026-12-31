# ROYAL CHESS

ROYAL CHESS adalah permainan catur dua pemain pada satu perangkat. Antarmuka dirancang untuk ponsel dan tetap responsif di desktop. Aturan permainan menggunakan `chess.js` yang disertakan secara lokal; setelah aplikasi dimuat satu kali melalui server lokal, shell aplikasi dan engine dapat digunakan tanpa jaringan.

## Menjalankan

Service worker dan instalasi PWA memerlukan `localhost` atau situs HTTPS. Dari direktori proyek, jalankan server statis:

```sh
python3 -m http.server 8000
```

Buka <http://localhost:8000>. Tidak diperlukan build, CDN, atau permintaan API eksternal. Setelah pemuatan pertama selesai, service worker menyimpan file aplikasi dan engine ke cache. Buka kembali aplikasi saat offline untuk bermain.

## Menguji

```sh
npm install
npm test
```

Pengujian memeriksa langkah legal, giliran, rokade, en passant, promosi, skakmat, stalemate, dan undo. Untuk menguji offline secara manual, muat aplikasi sekali, pastikan service worker aktif pada panel Application browser, lalu aktifkan mode offline dan muat ulang halaman. Di browser yang mendukung instalasi PWA, gunakan tombol pasang atau menu instal aplikasi.

## Isi proyek

- `index.html`, `style.css`, `script.js` — UI, papan dan interaksi permainan.
- `vendor/chess.js` — salinan engine `chess.js` 1.4.0 untuk runtime lokal; lisensi BSD 2-Clause disertakan di `vendor/LICENSE.chess.js`.
- `manifest.json`, `service-worker.js` — metadata instalasi dan cache offline.
- `assets/`, `icons/` — ikon aplikasi lokal.
- `tests/chess-rules.test.js` — pengujian aturan catur.

Mode melawan komputer ditampilkan sebagai fitur mendatang; permainan yang tersedia saat ini adalah dua pemain bergantian pada perangkat yang sama.
