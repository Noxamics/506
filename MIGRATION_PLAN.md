# MIGRATION PLAN — 506 Archive

> Laravel → React (Vite) + Express.js + PostgreSQL (Supabase) + Prisma

Dokumen ini adalah hasil audit proyek Laravel di folder `506` dan rencana migrasinya.
Source Laravel asli **tidak dihapus**; seluruhnya dipindahkan ke `laravel-original/`
sebagai arsip dan referensi.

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
project/
├── frontend/                 React 19 + Vite + React Router + Axios
│   └── Cloudflare Pages (static build)
├── backend/                  Express 4 + Prisma + Zod
│   ├── src/
│   ├── prisma/
│   └── api/index.js          entrypoint alternatif Vercel Functions
├── laravel-original/         arsip source Laravel (tidak diubah)
├── MIGRATION_PLAN.md
├── README.md
└── .gitignore
```

```
Browser (React)
  │  HTTPS + JWT httpOnly cookie (atau Bearer untuk tooling)
  ▼
Express API (Render Node / Vercel Functions)
  ├─ Helmet, CORS, rate limit
  ├─ Zod validation
  ├─ JWT auth middleware + ownership guard
  ├─ Prisma ORM
  ├─ Supabase Storage (private bucket) / local disk saat development
  └─ Supabase PostgreSQL (connection pooler)
```

### Pemetaan Laravel → React/Express

| Laravel | React | Express |
|---|---|---|
| `routes/web.php` | React Router (`App.jsx`) | `src/routes/*.js` |
| `AuthController` | `LoginPage`, `AuthContext` | `authController`, `authService` |
| `MemoryController@home` | `HomePage` | `GET /api/home` |
| `MemoryController@timeline` | `TimelinePage` | `GET /api/timeline` |
| `AlbumController` | `AlbumsPage`, `AlbumFormPage` (create/edit) | `albumController`, `albumService` |
| `PhotoController` | `AlbumShowPage`, `PhotoViewer`, `PhotoUploadModal` | `photoController`, `photoService` |
| Blade layout | `SiteLayout`, `Topbar`, `Footer` | — |
| Blade partials/forms | Reusable React components | Zod schemas |
| `@csrf` + session | JWT cookie + CORS credentials | `authMiddleware`, `cookie-parser` |
| Eloquent models/relations | — | Prisma models + `include` |
| Eloquent validation | HTML5 + inline messages | Zod schemas |
| `Storage::disk('local')` | — | `storageService` (Supabase/local) |
| `ZipArchive` | — | `archiver` |
| `abort(403/404)` | error toast / redirect | `AppError`, centralized error handler |
| `session('success')` | Toast context | `{ message }` response |

---

## 5. Struktur Database Baru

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

- **JWT httpOnly cookie** `506_token`, bukan localStorage, agar token tidak
  dapat dibaca JavaScript.
- `SameSite` dapat dikonfigurasi: `lax` untuk localhost, `none` + `Secure`
  untuk frontend/backend beda domain di produksi.
- Umur token: 12 jam (tanpa remember), 30 hari (remember).
- Endpoint login diberi rate limit 10 percobaan / 15 menit.
- Password diverifikasi dengan `bcryptjs` (implementasi bcrypt murni JS,
  kompatibel dengan hash `$2y$` Laravel).
- `password` tidak pernah dikirim ke response.
- Endpoint album/foto selalu memeriksa `user_id`; ID album/foto milik user lain
  menghasilkan 403/404.
- CORS hanya mengizinkan origin yang dikonfigurasi, dengan credentials.
- Helmet, body limit, validasi MIME + magic bytes file upload.
- Secret dan kredensial hanya lewat environment variables.
- Rate limit in-memory cocok untuk satu instance; untuk skala besar gunakan
  Redis/Upstash (didokumentasikan di README).

---

## 7. Upload & Penyimpanan File

Alur baru:

1. Frontend memilih file dan memvalidasi tipe/ukuran (10 MB, 30 file).
2. `POST /api/albums/:id/photos` (multipart) dikirim dengan cookie auth.
3. Backend memvalidasi MIME (`file-type` magic bytes), ukuran, dan jumlah.
4. File diunggah ke **Supabase Storage bucket privat** dengan nama unik
   `archive/{albumId}/{uuid}.{ext}`.
5. `path` disimpan di tabel `photos`.
6. Gambar diakses kembali melalui `GET /api/albums/:albumId/photos/:photoId/image`
   yang memeriksa ownership lalu streaming dari storage. Bucket tetap privat.
7. Unduhan memakai endpoint yang sama dengan `Content-Disposition`; banyak foto
   dibungkus ZIP menggunakan `archiver`.
8. Hapus foto/album menghapus row DB **dan** object storage.
9. Untuk development tanpa Supabase, `STORAGE_DRIVER=local` menyimpan file di
   `backend/uploads/` (tetap di luar source control).

Di production tidak ada penyimpanan permanen di filesystem host karena ephemeral/terbatas; file wajib masuk Supabase Storage.

---

## 8. Rencana Migrasi Data

1. Skema baru dibuat oleh Prisma Migration (bukan `db push`) agar reproducible.
2. Script `backend/scripts/migrate-from-laravel.js` membaca database Laravel
   (`SOURCE_DATABASE_URL`, PostgreSQL) dan:
   - menyalin `users` (termasuk hash password) dengan ID asli,
   - menyalin `albums` dan `photos` dengan ID asli,
   - mereset sequence PostgreSQL agar insert berikutnya tidak bentrok,
   - menyalin file dari `LARAVEL_STORAGE_PATH` ke storage tujuan (Supabase/local),
   - mempertahankan `created_at`, `updated_at`, `memory_date`, `taken_at`
     (timestamp tanpa zona waktu dibaca sebagai wall-clock mentah agar tidak bergeser),
   - tidak menghapus data sumber.
3. Verifikasi jumlah row dan sampel hash password.
4. Script idempotent (upsert) dan mendukung `--dry-run`.
5. Untuk instalasi baru tanpa data lama, `prisma/seed.js` membuat admin dari
   `ADMIN_NAME`/`ADMIN_EMAIL`/`ADMIN_PASSWORD` (tidak ada password hardcoded).

---

## 9. Potensi Masalah Migrasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Serverless tidak cocok untuk proses permanen | Server tidak bisa listen | `app.js` diekspor, `api/index.js` sebagai handler; Render memakai `server.js` untuk proses Node permanen |
| Prisma + Supabase pooler | Error "too many connections" | `DATABASE_URL` memakai pooler `?pgbouncer=true&connection_limit=1`, `DIRECT_URL` untuk migration |
| Cold start | Request pertama lambat | Prisma singleton, region Supabase/Render disamakan; Render Free tidur setelah idle |
| Cookie lintas domain | Login tidak tersimpan | `SameSite=None; Secure`, CORS credentials, atau proxy rewrite frontend → backend |
| Bucket Supabase publik | Foto privat bocor | Bucket private; akses hanya lewat endpoint ber-auth |
| Storage lokal di production ephemeral | File hilang setelah deploy/restart | Wajib `STORAGE_DRIVER=supabase` di produksi |
| ZIP banyak foto besar | Memory/timeout | Batas 30 × 10 MB, streaming archiver, `MAX_FILES_PER_UPLOAD=10` untuk Render Free |
| BigInt Prisma | `JSON.stringify` error | Serializer global BigInt → Number |
| Date-only timezone | Tanggal bergeser 1 hari | Simpan `DATE`, format dengan UTC di frontend |
| Urutan `taken_at` NULL | Timeline beda urutan | Replikasi `DESC NULLS FIRST`, fallback `created_at` |
| Rate limit in-memory | Tidak konsisten multi-instance | Dokumentasi Redis/Upstash untuk produksi |
| Hash Laravel `$2y$` | bcryptjs menolak? | bcryptjs mendukung `$2y$`; diuji dengan hash asli |
| Tidak ada reset password | Fitur tidak ada sejak awal | Tidak dibuat; tabel disiapkan untuk masa depan |
| CORS preflight multipart | Upload gagal | `cors` dengan methods/headers eksplisit |
| EXIF/orientasi foto | Foto tampil miring | Tidak diubah (parity); bisa ditambah auto-rotate di masa depan |
| Batas gratis Supabase/Render | Kuota, sleep, RAM 512 MB | Dokumentasi batas dan opsi Neon/Fly berbayar |

---

## 10. Tahapan Pengerjaan

| Tahap | Pekerjaan | Status |
|---|---|---|
| 1 | Audit dan dokumentasi Laravel | Selesai (dokumen ini) |
| 2 | Desain skema PostgreSQL + Prisma | Selesai — `backend/prisma/schema.prisma` + migration `init` |
| 3 | Backend Express: auth, album, foto, storage, download | Selesai — 20 test Vitest lulus |
| 4 | Frontend React: semua halaman dan komponen | Selesai — build Vite sukses |
| 5 | Integrasi frontend/backend/DB/storage | Selesai — smoke test via proxy Vite |
| 6 | Migrasi data lama (user, album, foto, file) | Selesai — 1 user, 7 album, 3 foto tersalin |
| 7 | Testing API, build frontend, smoke test | Selesai — lihat bagian 11 |
| 8 | Konfigurasi deployment Cloudflare Pages/Render/Supabase + dokumentasi | Selesai — lihat `README.md` |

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
- [x] Tolak file non-gambar, >10 MB, >30 file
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
- [ ] Prisma migrate sukses di Supabase — diverifikasi lokal; jalankan `migrate deploy` dari mesin lokal
- [ ] Backend Render merespons `/api/health` — verifikasi setelah deploy
- [ ] CORS + cookie produksi berfungsi (Pages ↔ Render) — verifikasi setelah deploy
- [ ] Upload ke Supabase Storage berhasil — verifikasi setelah deploy
- [ ] `_redirects` Cloudflare Pages terbawa ke `dist` — cek build lokal
- [x] Environment variables terdokumentasi
