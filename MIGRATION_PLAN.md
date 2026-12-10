# MIGRATION PLAN — 506 Archive

> Laravel → React (Vite) + Cloudflare Worker + Cloudflare KV

Dokumen ini adalah hasil audit proyek Laravel di folder `506` dan rencana migrasinya.
Source Laravel asli **tidak dihapus**; seluruhnya dipindahkan ke `laravel-original/`
sebagai arsip dan referensi.

Jalur produksi yang dipakai sekarang adalah **satu Cloudflare Worker** yang
menyajikan build React dan API, dengan metadata serta foto di **Cloudflare KV**.
Backend Express + Prisma + PostgreSQL tetap disimpan di `backend/` sebagai
referensi/development lokal, tetapi tidak dipakai di produksi.

---

## 1. Ringkasan Proyek

`506` adalah aplikasi arsip kenangan privat untuk dua orang. Pengguna dapat membuat
album, mengunggah foto, melihat galeri, melihat timeline per tahun, mengunduh foto
(satu atau sekaligus sebagai ZIP), serta menghapus foto/album.

Data produksi yang ditemukan saat audit:

| Item | Jumlah |
|---|---|
| User | 1 (`506.us`) |
| Album | 7 |
| Foto | 3 |
| File foto lokal | 3 file di `storage/app/private/archive/{album_id}/` |
| Database lama | PostgreSQL lokal, database `506` |
| Storage lama | Disk `local` (private), bukan public |

---

## 2. Arsitektur Lama

```
Browser
  │  HTML + Blade + CSS + inline vanilla JS
  ▼
Laravel 13 (PHP 8.3+)
  ├─ Session auth (database session, CSRF token, remember_token)
  ├─ Blade views (archive layout, auth login)
  ├─ Controllers (Auth, Memory, Album, Photo)
  ├─ Eloquent models + relations
  ├─ Validation via FormRequest inline rules
  ├─ Local private filesystem (storage/app/private)
  └─ PostgreSQL (users, albums, photos + tabel framework)
```

### Dependency utama

- `laravel/framework ^13.17`, `laravel/tinker ^3.0`
- PHP `^8.3`, ekstensi ZIP (untuk unduhan album)
- Vite 8 + Tailwind 4 (hanya untuk scaffold; UI arsip memakai `public/css/archive.css`)
- Tidak ada package auth pihak ketiga (Breeze/Jetstream/Sanctum) — auth ditulis manual.
- Tidak ada package upload/cloud storage; semua file disimpan di disk lokal.

### File penting

| File | Peran |
|---|---|
| `routes/web.php` | Seluruh route web |
| `app/Http/Controllers/AuthController.php` | Login, logout, session regenerate |
| `app/Http/Controllers/MemoryController.php` | Beranda dan timeline |
| `app/Http/Controllers/AlbumController.php` | CRUD album + otorisasi + hapus file |
| `app/Http/Controllers/PhotoController.php` | Upload, serve image, download single/ZIP, hapus foto |
| `app/Models/User.php`, `Album.php`, `Photo.php` | Relasi Eloquent |
| `resources/views/archive/*` | Semua halaman arsip |
| `resources/views/auth/login.blade.php` | Halaman login |
| `public/css/archive.css` | **Seluruh desain UI** (67 KB) |
| `database/migrations/*` | Skema users, albums, photos, tabel framework |

---

## 3. Fitur yang Wajib Dipertahankan

| # | Fitur | Detail perilaku lama |
|---|---|---|
| 1 | Login | Email + password, opsi "Ingat perangkat ini", pesan error "Email atau kata sandi tidak sesuai." |
| 2 | Logout | Hapus session, kembali ke login |
| 3 | Proteksi halaman | Semua halaman arsip hanya untuk user login |
| 4 | Beranda | Hero, 6 album terbaru dalam fan card, statistik jumlah album/foto, 8 foto terbaru, kartu duo, collage, quote |
| 5 | Album index | Grid album, cover foto pertama, jumlah foto, tanggal, tombol hapus dengan konfirmasi |
| 6 | Album create | Form judul, deskripsi, tanggal kenangan, toggle featured; konfirmasi sebelum simpan |
| 7 | Album edit | Form yang sama, pre-filled; konfirmasi sebelum simpan |
| 8 | Album show | Header album, cover gallery, aksi tambah foto/sunting/unduh/pilih foto/hapus |
| 9 | Upload foto | Drag & drop / pilih file, JPG/PNG/WEBP, maks 10 MB/foto, maks 30 foto, preview, validasi klien, progress state |
| 10 | Gallery | Grid foto, caption + tanggal, hover caption |
| 11 | Photo viewer | Klik foto, navigasi prev/next, keyboard arrow, zoom in/out, fullscreen, counter |
| 12 | Context menu | Klik kanan foto: lihat, pilih, unduh, hapus |
| 13 | Multi-select | Mode pilih, checkbox, pilih semua/batalkan, toolbar jumlah terpilih |
| 14 | Bulk delete | Konfirmasi dan hapus banyak foto + file storage |
| 15 | Bulk download | Unduh semua / foto terpilih; 1 foto = file langsung, >1 = ZIP |
| 16 | Delete album | Konfirmasi, hapus album + semua foto + file storage |
| 17 | Timeline | Semua foto user, dikelompokkan per tahun (taken_at atau created_at), urut terbaru |
| 18 | Flash message | Sukses/error setelah aksi |
| 19 | Validasi server | Pesan validasi berbahasa Indonesia |
| 20 | Otorisasi | User hanya bisa mengakses album/fotonya sendiri (403/404) |
| 21 | Desain | Dark cinematic + ivory collage, Instrument Sans/Serif, responsive desktop/mobile |
| 22 | Modal konfirmasi | Modal bersama untuk simpan/hapus, termasuk validasi form |

### Tidak ada di proyek lama (tidak perlu dibuat)

- Registrasi publik
- Role/permission multi-user
- Reset password (tabel ada, route tidak ada)
- API publik / mobile app
- Komentar, like, share link publik
- Background jobs, queue worker, broadcasting

---

## 4. Arsitektur Baru

```
506/
├── frontend/                 React 19 + Vite + React Router + Axios
│   └── dist/                 build statis, diunggah sebagai assets Worker
├── cloudflare/               Worker produksi
│   ├── src/                  API, auth, state KV, upload/gambar, serializer
│   ├── seed/                 state.json + images.js (data awal)
│   ├── scripts/              export seed + create KV namespace
│   └── tests/                unit test + e2e lokal
├── backend/                  Express 4 + Prisma + Zod (lokal/referensi)
│   ├── src/
│   ├── prisma/
│   └── api/index.js
├── laravel-original/         arsip source Laravel (tidak diubah)
├── wrangler.jsonc            Worker, assets, KV binding SITE
├── MIGRATION_PLAN.md
├── README.md
└── .gitignore
```

```
Browser (React)
  │  HTTPS + cookie httpOnly 506_token, satu origin
  ▼
Cloudflare Worker (506-archive)
  ├─ assets: frontend/dist (SPA fallback)
  ├─ /api/*: routing API arsip
  ├─ auth: PBKDF2 (default) / bcrypt opsional, session HMAC-SHA256
  ├─ state: KV binding SITE → users, albums, photos, counters
  └─ foto: KV uploads/... atau gambar seed yang dibundel
```

Karena frontend dan API satu origin, `VITE_API_URL` boleh kosong dan tidak ada
CORS/cookie lintas domain. Backend Express lama tetap bisa dijalankan untuk
development lokal dengan proxy Vite.

### Pemetaan Laravel → React/Worker

| Laravel | React | Worker |
|---|---|---|
| `routes/web.php` | React Router (`App.jsx`) | routing di `cloudflare/src/worker.js` |
| `AuthController` | `LoginPage`, `AuthContext` | `handleLogin`/`handleMe` + `auth.js` |
| `MemoryController@home` | `HomePage` | `GET /api/home` |
| `MemoryController@timeline` | `TimelinePage` | `GET /api/timeline` |
| `AlbumController` | `AlbumsPage`, `AlbumFormPage` (create/edit) | `handleAlbums`/`handleAlbum` |
| `PhotoController` | `AlbumShowPage`, `PhotoViewer`, `PhotoUploadModal` | `handleUpload`, `handleDownload`, `handleImage` |
| Blade layout | `SiteLayout`, `Topbar`, `Footer` | — |
| Blade partials/forms | Reusable React components | `validators.js` |
| `@csrf` + session | cookie session + SameSite | `auth.js` + cookie HMAC |
| Eloquent models/relations | — | dokumen state KV + serializer |
| Eloquent validation | HTML5 + inline messages | `validators.js` |
| `Storage::disk('local')` | — | KV `uploads/...` + seed images |
| `ZipArchive` | — | `fflate` `zipSync` |
| `abort(403/404)` | error toast / redirect | `HttpError`, `errorJson` |
| `session('success')` | Toast context | `{ message }` response |

---

## 5. Struktur Data

Skema di bawah adalah bentuk relasional yang dipakai backend Express/Prisma
(referensi dan development lokal). Di produksi Cloudflare, data yang sama
disimpan sebagai satu dokumen JSON di KV key `state` dengan koleksi `users`,
`albums`, `photos`, dan `counters`; serializer Worker menghasilkan bentuk API
yang identik dengan backend lama.

```json
{
  "version": 1,
  "users": [],
  "albums": [],
  "photos": [],
  "counters": { "album": 4, "photo": 5 }
}
```

### `users`

| Kolom | Tipe | Catatan |
|---|---|---|
| `id` | `BIGSERIAL` PK | dipertahankan |
| `name` | `VARCHAR(255)` | |
| `email` | `VARCHAR(255)` UNIQUE | |
| `email_verified_at` | `TIMESTAMP(0)` NULL | |
| `password` | `VARCHAR(255)` | hash bcrypt, kompatibel dengan hash Laravel |
| `created_at` | `TIMESTAMP(0)` NULL | |
| `updated_at` | `TIMESTAMP(0)` NULL | |

`remember_token` tidak diperlukan karena auth memakai JWT. Kolom ini tidak
disalin. Tabel `sessions`, `cache`, `cache_locks`, `jobs`, `job_batches`,
`failed_jobs` tidak dibuat karena merupakan infrastruktur framework yang
digantikan JWT. `password_reset_tokens` tetap dibuat untuk kompatibilitas
struktur, meskipun belum ada route reset password.

### `albums`

| Kolom | Tipe | Catatan |
|---|---|---|
| `id` | `BIGSERIAL` PK | |
| `user_id` | `BIGINT` FK → `users.id` ON DELETE CASCADE | |
| `title` | `VARCHAR(120)` | |
| `description` | `TEXT` NULL | |
| `memory_date` | `DATE` NULL | |
| `is_featured` | `BOOLEAN` DEFAULT false | |
| `created_at`, `updated_at` | `TIMESTAMP(0)` NULL | |

Index: `(user_id, memory_date)`.

### `photos`

| Kolom | Tipe | Catatan |
|---|---|---|
| `id` | `BIGSERIAL` PK | |
| `album_id` | `BIGINT` FK → `albums.id` ON DELETE CASCADE | |
| `path` | `VARCHAR(255)` | key object storage, mis. `archive/3/uuid.jpg` |
| `caption` | `VARCHAR(500)` NULL | |
| `taken_at` | `DATE` NULL | |
| `sort_order` | `INTEGER` DEFAULT 0 | |
| `created_at`, `updated_at` | `TIMESTAMP(0)` NULL | |

Index: `(album_id, taken_at)`.

### `password_reset_tokens`

`email` PK, `token`, `created_at` NULL. Dipertahankan untuk kompatibilitas.

---

## 6. Autentikasi & Keamanan

- **Cookie httpOnly** `506_token`, bukan localStorage, agar token tidak dapat
  dibaca JavaScript. Session ditandatangani **HMAC-SHA256** dengan `AUTH_SECRET`.
- `SameSite=Lax` karena frontend dan API satu origin; `Secure` aktif di produksi.
- Umur sesi: 12 jam (tanpa remember), 30 hari (remember).
- Endpoint login diberi rate limit 10 percobaan / 10 menit per IP.
- Password default diverifikasi dengan **PBKDF2-SHA256 + salt** (1000 iterasi)
  agar tetap muat di CPU 10 ms Workers Free. Hash bcrypt Laravel asli tetap
  disimpan; `AUTH_STRICT=true` memakai bcrypt dan membutuhkan Workers Paid.
- `password` tidak pernah dikirim ke response.
- Endpoint album/foto selalu memeriksa `userId`; ID album/foto milik user lain
  menghasilkan 403/404.
- Upload divalidasi **magic bytes** (JPG/PNG/WEBP), bukan hanya MIME/ekstensi.
- Foto hanya keluar lewat endpoint API ber-auth; KV tidak diekspos langsung.
- Secret dan kredensial hanya lewat secret Worker/environment variables.
- Rate limit in-memory hanya per isolate; untuk skala besar perlu Durable Object
  atau rate limiter terpusat.

---

## 7. Upload & Penyimpanan File

Alur produksi:

1. Frontend memilih file dan memvalidasi tipe/ukuran (10 MB, maks 10 file,
   total 60 MB per request).
2. `POST /api/albums/:id/photos` (multipart) dikirim dengan cookie auth.
3. Worker memvalidasi magic bytes, ukuran per file, dan total ukuran.
4. File disimpan ke **KV** dengan key `uploads/{albumId}/{uuid}.{ext}`.
5. `path` disimpan di dokumen state `photos`.
6. Gambar diakses lewat `GET /api/albums/:albumId/photos/:photoId/image` yang
   memeriksa ownership lalu mengambil byte dari KV (atau seed yang dibundel).
7. Unduhan memakai endpoint yang sama dengan `Content-Disposition`; banyak foto
   dibungkus ZIP di memori menggunakan `fflate`.
8. Hapus foto/album menghapus entri state **dan** nilai KV gambar.
9. Gambar seed dari Laravel diekspor ke `cloudflare/seed/images.js` sehingga
   arsip lama tetap tampil tanpa upload ulang.
10. Data awal dibuat dengan `cloudflare/scripts/export-seed.mjs` dari PostgreSQL
    lokal `506_new`; ID dan timestamp asli dipertahankan.

Batasan Worker (request ~100 MB, memori ~128 MB) membuat 30 × 10 MB tidak aman,
karena itu batas produksi diturunkan menjadi 10 file / 60 MB total.

---

## 8. Rencana Migrasi Data

1. Skema referensi dibuat oleh Prisma Migration (bukan `db push`) agar reproducible.
2. Script `backend/scripts/migrate-from-laravel.js` membaca database Laravel
   (`SOURCE_DATABASE_URL`, PostgreSQL) dan menyalin `users`, `albums`, `photos`
   dengan ID asli serta file foto ke storage lokal.
3. Untuk Cloudflare, `cloudflare/scripts/export-seed.mjs` membaca database lokal
   `506_new` lalu menulis `cloudflare/seed/state.json` dan
   `cloudflare/seed/images.js` (gambar base64). ID, timestamp, `memory_date`,
   dan `taken_at` dipertahankan.
4. Password di-seed sebagai PBKDF2 (dibuat saat ekspor) dan hash bcrypt asli
   tetap disimpan sebagai cadangan.
5. Seed hanya dipakai saat KV belum memiliki key `state`; setelah itu KV adalah
   sumber data produksi.
6. Verifikasi jumlah row dan sampel gambar dilakukan oleh unit test + e2e Worker.
7. Script idempotent (upsert/`--force`) dan mendukung `--dry-run` pada jalur
   Express lama.
8. Untuk instalasi baru tanpa data lama, `prisma/seed.js` membuat admin dari
   `ADMIN_NAME`/`ADMIN_EMAIL`/`ADMIN_PASSWORD` (tidak ada password hardcoded).

---

## 9. Potensi Masalah Migrasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Workers Free CPU 10 ms | Login bcrypt cost 12 timeout | Default PBKDF2 1000 iterasi; bcrypt hanya `AUTH_STRICT=true` + Workers Paid |
| KV eventual consistency | Perubahan dari perangkat lain telat terlihat | Cache in-memory 2 detik; dokumentasi batas; opsi D1/DO untuk konsistensi kuat |
| KV satu dokumen state | Write saling menimpa saat bersamaan | Arsip single-user; tulis state setelah validasi; hindari edit paralel |
| KV free 1 GB / 1000 write per hari | Kuota habis | Arsip kecil; dokumentasi kuota dan backup |
| Request body Worker ~100 MB, memori ~128 MB | 30 × 10 MB gagal | Batas 10 file / 60 MB per request; `MAX_TOTAL_MB` |
| ZIP dibuat di memori | Album besar kehabisan memori | ZIP untuk jumlah kecil; dokumentasi batas |
| Cookie lintas domain | Login tidak tersimpan | Frontend + API satu Worker, `SameSite=Lax`, tanpa CORS |
| Bucket/KV publik | Foto privat bocor | Tidak ada URL KV langsung; akses hanya lewat endpoint ber-auth |
| MIME palsu | File berbahaya masuk | Validasi magic bytes, bukan hanya `Content-Type` |
| BigInt/number | Serializer error | State memakai number; serializer mengonversi eksplisit |
| Date-only timezone | Tanggal bergeser 1 hari | Simpan `YYYY-MM-DD`, format UTC di frontend |
| Urutan `takenAt` NULL | Timeline beda urutan | Replikasi aturan backend lama, fallback `createdAt` |
| Rate limit in-memory | Tidak konsisten multi-isolate | Dokumentasi; opsi rate limiter terpusat |
| Hash Laravel `$2y$` | Verifikasi gagal | Hash bcrypt asli disimpan; diuji; PBKDF2 untuk default |
| Deep link SPA | `/albums/3` 404 | `assets.not_found_handling: single-page-application` |
| Seed images besar | Bundle Worker membengkak | Gambar seed 3 file ~500 KB; foto baru masuk KV |
| EXIF/orientasi foto | Foto tampil miring | Tidak diubah (parity); bisa ditambah auto-rotate nanti |

---

## 10. Tahapan Pengerjaan

| Tahap | Pekerjaan | Status |
|---|---|---|
| 1 | Audit dan dokumentasi Laravel | Selesai (dokumen ini) |
| 2 | Desain skema PostgreSQL + Prisma | Selesai — `backend/prisma/schema.prisma` + migration `init` |
| 3 | Backend Express: auth, album, foto, storage, download | Selesai — 20 test Vitest lulus |
| 4 | Frontend React: semua halaman dan komponen | Selesai — build Vite sukses |
| 5 | Integrasi frontend/backend/DB/storage | Selesai — smoke test via proxy Vite |
| 6 | Migrasi data lama (user, album, foto, file) | Selesai — 1 user, 2 album, 3 foto tersalin |
| 7 | Testing API, build frontend, smoke test | Selesai — lihat bagian 11 |
| 8 | Port API ke Cloudflare Worker + KV | Selesai — `cloudflare/src/*`, seed, 8 unit test + e2e lulus |
| 9 | Deployment satu Worker Cloudflare + dokumentasi | Selesai di repo — deploy menunggu `wrangler login` + KV ID |
| 10 | Backend Express/Prisma + Supabase (jalur lama) | Dipertahankan sebagai referensi/lokal, bukan produksi |

---

## 11. Checklist Pengujian

### Auth
- [x] Login benar → cookie terpasang, redirect ke beranda
- [x] Login salah → pesan error, tidak ada cookie
- [x] Remember me → masa berlaku cookie 30 hari
- [x] Logout → cookie dihapus, endpoint terproteksi 401
- [x] Akses halaman tanpa login → redirect login
- [x] Password hash Laravel lama tetap bisa login

### Album
- [x] List album hanya milik user
- [x] Create dengan validasi judul/deskripsi/tanggal
- [x] Edit album
- [x] Hapus album + file storage
- [x] Album user lain → 403/404
- [x] Featured album tersimpan

### Foto
- [x] Upload 1 dan banyak foto
- [x] Tolak file non-gambar, >10 MB, >10 file, total >60 MB
- [ ] Preview dan progress upload — verifikasi visual manual
- [x] Gambar tampil via endpoint privat
- [x] Caption/tanggal tampil
- [ ] Viewer: next/prev/keyboard/zoom/fullscreen — verifikasi visual manual
- [ ] Multi-select, pilih semua, batal — verifikasi visual manual
- [x] Hapus satu dan bulk
- [x] Unduh satu file
- [x] Unduh banyak file sebagai ZIP
- [x] File terhapus dari storage saat foto/album dihapus

### Timeline & Home
- [x] Statistik album/foto benar
- [x] Fan card maksimal 6 album
- [x] Recent photos maksimal 8
- [x] Timeline dikelompokkan per tahun
- [ ] Empty state tampil saat belum ada data — verifikasi visual manual

### UI/UX
- [x] Layout, warna, font, dan komponen sama dengan versi Laravel
- [ ] Responsive 360px, 768px, 1440px — verifikasi visual manual
- [x] Modal konfirmasi simpan/hapus
- [x] Flash sukses/error
- [x] Tidak ada console error pada build

### Deployment
- [x] `npm run build` frontend sukses
- [x] `wrangler deploy --dry-run` sukses (Worker + assets terbaca)
- [x] Unit test Worker lulus (`npm run test:worker`)
- [x] E2E Worker lokal lulus (`cloudflare/tests/e2e.mjs`)
- [ ] `wrangler login` + `npm run cf:create-kv` — dijalankan pengguna
- [ ] Deploy pertama (`npm run deploy`) agar Worker terdaftar
- [ ] `wrangler secret put AUTH_SECRET` — dijalankan pengguna, lalu verifikasi login
- [ ] Deploy produksi + verifikasi `/api/health`, login, upload, ZIP, deep link
- [x] Environment variables dan secret terdokumentasi di `README.md`
