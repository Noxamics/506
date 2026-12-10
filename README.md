# 506 — Arsip Kecil Kita

Aplikasi arsip kenangan privat yang dimigrasikan dari Laravel + Blade menjadi
**React (Vite) + Express.js + Prisma + PostgreSQL**, dengan opsi penyimpanan
**Supabase Storage** untuk produksi.

- Frontend: React 19, Vite, React Router, Axios
- Backend: Express 4, Prisma ORM, Zod, JWT httpOnly cookie
- Database: PostgreSQL / Supabase PostgreSQL
- Storage: Supabase Storage (private bucket) atau disk lokal saat development
- Deployment: **Cloudflare Pages** (frontend) + **Render** (backend) + **Supabase** (PostgreSQL & Storage)

Source Laravel asli tetap disimpan di `laravel-original/` dan tidak diubah.

---

## 1. Struktur Proyek

```
506/
├── frontend/
│   ├── src/
│   │   ├── assets/          archive.css (desain asli) + tambahan kecil
│   │   ├── components/      Topbar, upload modal, photo viewer, feedback
│   │   ├── contexts/        Auth, Toast, Confirm
│   │   ├── hooks/           useDocumentTitle, usePhotoSelection
│   │   ├── layouts/         SiteLayout
│   │   ├── pages/           Login, Home, Albums, Album form/detail, Timeline
│   │   ├── services/        API + auth/album/photo/memory service
│   │   ├── utils/           tanggal, validasi upload
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── public/_redirects   SPA fallback Cloudflare Pages
│   └── vite.config.js
│
├── backend/
│   ├── api/index.js         entrypoint alternatif Vercel Functions
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.js
│   ├── scripts/
│   │   └── migrate-from-laravel.js
│   ├── src/
│   │   ├── config/          env + Prisma singleton
│   │   ├── controllers/     auth, home, album, photo
│   │   ├── middleware/      auth, upload, validasi, rate limit, error
│   │   ├── routes/
│   │   ├── services/        business logic, storage, ZIP
│   │   ├── utils/
│   │   ├── validators/      Zod schemas
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/               Vitest + Supertest
│   ├── .env.example
│   ├── .env.test.example
│   └── vercel.json         (opsional, alternatif Vercel Functions)
│
├── laravel-original/        arsip source Laravel (referensi)
├── render.yaml             blueprint backend Render
├── MIGRATION_PLAN.md        audit, pemetaan, risiko, checklist
├── README.md
└── .gitignore
```

---

## 2. Prasyarat

- Node.js **20+** (disarankan 22/24)
- npm 10+
- PostgreSQL 14+ lokal, atau Supabase PostgreSQL
- pgAdmin 4 (opsional, untuk mengelola database)
- Akun Supabase (untuk storage & database produksi)
- Akun Cloudflare (frontend Pages)
- Akun Render (backend Node)
- Repo Git di GitHub/GitLab (Cloudflare Pages & Render deploy dari repo)

---

## 3. Menjalankan Secara Lokal

### 3.1 Database

Buat database baru (jangan menimpa database Laravel lama):

```sql
CREATE DATABASE "506_new";
```

Lewat pgAdmin: klik kanan **Databases → Create → Database**, isi nama `506_new`.

### 3.2 Backend

```bash
cd backend
npm install
cp .env.example .env        # Windows: Copy-Item .env.example .env
```

Edit `backend/.env`:

```env
DATABASE_URL=postgresql://postgres:PASSWORD@127.0.0.1:5432/506_new
DIRECT_URL=postgresql://postgres:PASSWORD@127.0.0.1:5432/506_new
JWT_SECRET=buat-secret-acak-minimal-32-karakter
CORS_ORIGIN=http://localhost:5173
STORAGE_DRIVER=local
LOCAL_STORAGE_PATH=./uploads
```

Lalu:

```bash
npx prisma generate
npx prisma migrate deploy
```

Untuk instalasi baru tanpa data lama, buat admin dari environment (bukan data dummy):

```bash
# set ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD di .env
npm run seed
```

Atau migrasikan data Laravel lama (lihat bagian 7).

Jalankan backend:

```bash
npm run dev
# http://localhost:4000
# health check: http://localhost:4000/api/health
```

### 3.3 Frontend

```bash
cd frontend
npm install
cp .env.example .env        # Windows: Copy-Item .env.example .env
npm run dev
# http://localhost:5173
```

Default frontend memakai proxy Vite `/api → http://localhost:4000`, jadi
`VITE_API_URL` boleh kosong saat development. Untuk menembak backend lain:

```env
VITE_API_URL=http://localhost:4000/api
```

### 3.4 Login

Gunakan akun yang di-seed atau akun hasil migrasi Laravel. Password lama tetap
berlaku karena hash bcrypt Laravel disalin apa adanya.

---

## 4. Environment Variables

### Backend (`backend/.env`)

| Variable | Wajib | Default | Keterangan |
|---|---|---|---|
| `NODE_ENV` | ya | `development` | `production` mengaktifkan cookie secure & pesan error aman |
| `PORT` | tidak | `4000` | Port lokal |
| `DATABASE_URL` | ya | — | URL PostgreSQL; gunakan pooler Supabase di produksi |
| `DIRECT_URL` | ya | — | Koneksi langsung untuk Prisma migration |
| `JWT_SECRET` | ya | — | Minimal 32 karakter di produksi |
| `JWT_EXPIRES_IN` | tidak | `12h` | Umur token tanpa remember |
| `JWT_REMEMBER_EXPIRES_IN` | tidak | `30d` | Umur token dengan remember |
| `AUTH_COOKIE_NAME` | tidak | `506_token` | Nama cookie |
| `AUTH_COOKIE_SAMESITE` | tidak | `lax` | `lax` lokal; `none` untuk beda domain (HTTPS) |
| `AUTH_COOKIE_SECURE` | tidak | `true` di production | Wajib `true` untuk `SameSite=None` |
| `CORS_ORIGIN` | ya | `http://localhost:5173` | Pisahkan dengan koma jika lebih dari satu |
| `STORAGE_DRIVER` | ya | `local` | `local` atau `supabase` |
| `LOCAL_STORAGE_PATH` | tidak | `./uploads` | Hanya untuk driver local |
| `SUPABASE_URL` | jika supabase | — | Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | jika supabase | — | **Rahasia**, jangan pernah ke frontend |
| `SUPABASE_BUCKET` | tidak | `photos` | Bucket privat |
| `MAX_FILE_SIZE_MB` | tidak | `10` | Batas per file |
| `MAX_FILES_PER_UPLOAD` | tidak | `30` | Batas per request |
| `RATE_LIMIT_DISABLED` | tidak | `false` | `true` hanya untuk test |
| `PUBLIC_APP_URL` | tidak | `http://localhost:5173` | Untuk dokumentasi/link |
| `SOURCE_DATABASE_URL` | migrasi | — | Database Laravel lama |
| `LARAVEL_STORAGE_PATH` | migrasi | `../laravel-original/storage/app/private` | Root file lama |

### Frontend (`frontend/.env`)

| Variable | Wajib | Keterangan |
|---|---|---|
| `VITE_API_URL` | produksi | Contoh `https://506-api.onrender.com/api`. Kosongkan untuk proxy lokal. |

---

## 5. API

Base URL lokal: `http://localhost:4000/api`.
Semua endpoint selain login/health membutuhkan cookie `506_token` (atau header
`Authorization: Bearer <jwt>` untuk tooling).

| Method | Endpoint | Auth | Keterangan |
|---|---|---|---|
| GET | `/health` | — | Health check |
| POST | `/auth/login` | — | Body `{ email, password, remember }`; set cookie |
| POST | `/auth/logout` | — | Hapus cookie |
| GET | `/auth/me` | ya | User aktif |
| GET | `/home` | ya | Album (6), statistik, 8 foto terbaru |
| GET | `/timeline` | ya | Foto dikelompokkan per tahun |
| GET | `/albums` | ya | List album + featured |
| POST | `/albums` | ya | Body `{ title, description?, memoryDate?, isFeatured? }` |
| GET | `/albums/:albumId` | ya | Detail album + semua foto |
| PUT | `/albums/:albumId` | ya | Update album |
| DELETE | `/albums/:albumId` | ya | Hapus album + foto + file storage |
| POST | `/albums/:albumId/photos` | ya | Multipart `photos[]` (maks 30 × 10 MB) |
| GET | `/albums/:albumId/photos/:photoId/image` | ya | Stream gambar privat |
| POST | `/albums/:albumId/photos/download` | ya | Body `{ photoIds: [] }`; file atau ZIP |
| DELETE | `/albums/:albumId/photos/bulk` | ya | Body `{ photoIds: [] }` |
| DELETE | `/albums/:albumId/photos/:photoId` | ya | Hapus satu foto |

Contoh:

```bash
# login + simpan cookie
curl -c cookies.txt -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"PASSWORD_ANDA","remember":true}'

# list album
curl -b cookies.txt http://localhost:4000/api/albums

# upload
curl -b cookies.txt -X POST http://localhost:4000/api/albums/1/photos \
  -F "photos=@foto1.jpg" -F "photos=@foto2.jpg"

# unduh ZIP
curl -b cookies.txt -X POST http://localhost:4000/api/albums/1/photos/download \
  -H "Content-Type: application/json" \
  -d '{"photoIds":[1,3]}' -o album.zip
```

### Format error

```json
{ "message": "Beri album ini sebuah judul.", "errors": { "title": "..." } }
```

Status: `400` body tidak valid, `401` belum login, `403` bukan pemilik,
`404` tidak ditemukan, `413` file terlalu besar, `422` validasi, `429` rate limit,
`500` server.

---

## 6. Autentikasi & Keamanan

- Password di-hash **bcrypt** (bcryptjs), hash Laravel `$2y$` tetap kompatibel.
- JWT disimpan pada **httpOnly cookie** `506_token`; tidak ada token di localStorage.
- `remember` memperpanjang cookie menjadi 30 hari; tanpa remember 12 jam.
- Login dibatasi 10 percobaan / 15 menit; API 600 request / 15 menit.
- CORS hanya mengizinkan origin yang dikonfigurasi, dengan credentials.
- Semua akses album/foto diperiksa kepemilikannya (`user_id`).
- Upload divalidasi MIME + **magic bytes** (`file-type`), bukan hanya ekstensi.
- Error production tidak membocorkan stack trace.
- Jangan commit `.env`; gunakan environment variables di Render/Cloudflare/Supabase.

### Matriks cookie

| Skenario | `AUTH_COOKIE_SAMESITE` | `AUTH_COOKIE_SECURE` |
|---|---|---|
| Localhost | `lax` | `false` |
| Frontend & backend satu domain (rewrite/proxy) | `lax` | `true` |
| Frontend `*.pages.dev`, backend `*.onrender.com` | `none` | `true` |
| Frontend `app.domain.com`, backend `api.domain.com` | `lax` | `true` |

Jika cookie tidak tersimpan di produksi, cek HTTPS, `SameSite=None`, CORS
`credentials`, dan pastikan frontend mengirim `withCredentials: true`.

---

## 7. Migrasi Data Laravel

Script membaca database Laravel (PostgreSQL atau SQLite) dan menyalin:

- users (termasuk hash password, ID asli)
- albums (ID asli, tanggal, featured)
- photos (ID asli, path, caption, tanggal, sort order)
- file foto dari `LARAVEL_STORAGE_PATH` ke storage tujuan
- sequence PostgreSQL di-reset agar insert baru tidak bentrok

Set di `backend/.env`:

```env
SOURCE_DATABASE_URL=postgresql://postgres:PASSWORD@127.0.0.1:5432/506
LARAVEL_STORAGE_PATH=../laravel-original/storage/app/private
```

Jalankan dari folder `backend`:

```bash
# lihat jumlah data tanpa menulis
node scripts/migrate-from-laravel.js --dry-run

# migrasi database + file
npm run migrate:laravel

# hanya database, tanpa file
node scripts/migrate-from-laravel.js --skip-files
```

Script **idempotent** (upsert berdasarkan ID) dan tidak menghapus database sumber.
Untuk SQLite, isi `SOURCE_DATABASE_URL` dengan path file, mis.
`../laravel-original/database/database.sqlite` (butuh Node 22+ untuk `node:sqlite`).

Setelah migrasi, login memakai email & password Laravel lama.
Jika ada foto yang filenya tidak ditemukan, script memberi warning per file;
row tetap disalin agar data tidak hilang, tetapi gambar akan 404 sampai file
dipulihkan.

---

## 8. Storage: Supabase

### 8.1 Membuat bucket

1. Buka Supabase Dashboard → **Storage**.
2. **New bucket** → nama `photos`.
3. **Public bucket: OFF** (wajib, karena foto privat).
4. Tidak perlu policy publik; backend memakai **service role key**.
5. Isi environment backend:

```env
STORAGE_DRIVER=supabase
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=service-role-key
SUPABASE_BUCKET=photos
```

Alur: file diunggah backend → bucket privat → path disimpan di `photos.path` →
gambar diakses kembali lewat endpoint API yang memeriksa login & ownership.
Service role key hanya ada di backend; jangan pernah memakai `VITE_` prefix.

### 8.2 Development tanpa Supabase

```env
STORAGE_DRIVER=local
LOCAL_STORAGE_PATH=./uploads
```

File tersimpan di `backend/uploads/archive/{albumId}/...` dan di-serve oleh API.
Folder `uploads/` sudah di-ignore git.

---

## 9. Database: Supabase + pgAdmin

1. Buat project Supabase.
2. **Project Settings → Database**:
   - Connection pooling (port `6543`) → `DATABASE_URL`
   - Direct connection (port `5432`) → `DIRECT_URL`
3. Contoh:

```env
DATABASE_URL=postgresql://postgres.xxxx:PASSWORD@aws-0-region.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1
DIRECT_URL=postgresql://postgres.xxxx:PASSWORD@aws-0-region.pooler.supabase.com:5432/postgres
```

4. Jalankan migration dari mesin lokal:

```bash
cd backend
npx prisma migrate deploy
```

5. **pgAdmin 4**:
   - Register → Server
   - Host: `aws-0-region.pooler.supabase.com` (direct) atau host direct
   - Port: `5432` (direct) / `6543` (pooler, untuk query biasa)
   - Database: `postgres`
   - Username: `postgres.xxxx`
   - Password: password database
   - SSL: **Require**

Gunakan koneksi **direct** untuk migration dan pgAdmin; gunakan **pooler** untuk
runtime serverless agar tidak kehabisan koneksi.

---

## 10. Deployment

### 10.1 Frontend → Cloudflare Pages

1. Cloudflare Dashboard → **Workers & Pages → Create → Pages → Connect to Git**.
2. Pilih repo, **Root Directory** `frontend` (kalau monorepo).
3. Framework preset: **Vite**.
4. Build Command: `npm run build`; Output directory: `dist`.
5. Environment:
   - `VITE_API_URL=https://<backend>.onrender.com/api` (atau `https://api.domain.com/api`)
   - `NODE_VERSION=22`
6. Deploy. `frontend/public/_redirects` menangani SPA fallback React Router
   (`/*  /index.html  200`), jadi refresh di `/albums/3` tidak 404.

### 10.2 Backend → Render

Cara cepat: **New → Blueprint** dan pilih `render.yaml` di root repo. Blueprint
membuat web service `506-api` dengan root `backend`, build
`npm install && npx prisma generate`, start `npm start`, health check
`/api/health`.

Atau manual:

- **New → Web Service**, Root Directory `backend`.
- Build: `npm install && npx prisma generate`.
- Start: `npm start`.
- Health check: `/api/health`.
- Runtime Node, `NODE_VERSION=22`.

Environment produksi:

| Variable | Nilai |
|---|---|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | pooler Supabase 6543 `?pgbouncer=true&connection_limit=1` |
| `DIRECT_URL` | direct/session pooler Supabase 5432 |
| `JWT_SECRET` | acak ≥ 32 karakter |
| `CORS_ORIGIN` | `https://<project>.pages.dev` atau `https://app.domain.com` |
| `AUTH_COOKIE_SAMESITE` | `none` untuk pages.dev/onrender.com; `lax` untuk domain custom satu site |
| `AUTH_COOKIE_SECURE` | `true` |
| `STORAGE_DRIVER` | `supabase` |
| `SUPABASE_URL` | `https://<ref>.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | service role key (rahasia) |
| `SUPABASE_BUCKET` | `photos` |
| `PUBLIC_APP_URL` | URL frontend |

Jalankan `npx prisma migrate deploy` dari lokal ke Supabase (bukan dari build
Render), lalu migrasi data seperti bagian 7.

Catatan Render Free:

- Service tidur setelah ±15 menit idle; request pertama bisa 30–60 detik.
- RAM 512 MB. Backend memakai `multer.memoryStorage`, jadi 30 × 10 MB berisiko
  OOM. Untuk paket gratis set `MAX_FILES_PER_UPLOAD=10` (sudah ada di
  `render.yaml`) atau turunkan `MAX_FILE_SIZE_MB`. Pakai Render berbayar jika
  harus tetap 30 × 10 MB.
- Rate limit in-memory hanya per instance; untuk skala besar gunakan Redis/Upstash.

### 10.3 Alternatif backend → Vercel Functions

Masih didukung lewat `backend/api/index.js` dan `backend/vercel.json`:

1. Import repo, **Root Directory** `backend`.
2. Build Command: `npx prisma generate`.
3. Environment sama seperti Render, tetapi `CORS_ORIGIN=https://<frontend>.vercel.app`.
4. Deploy, tes `https://<backend>.vercel.app/api/health`.
5. Jalankan `npx prisma migrate deploy` dari lokal.

Catatan serverless: jangan menyimpan file permanen di filesystem function;
wajib `STORAGE_DRIVER=supabase`; ZIP 30 × 10 MB bisa berat.

### 10.4 Alternatif frontend → Vercel

1. Import repo, **Root Directory** `frontend`.
2. Framework preset Vite; build `npm run build`; output `dist`.
3. Env `VITE_API_URL=https://<backend>/api`.
4. Tambahkan rewrite SPA `/(.*) → /index.html` di project Vercel (setara
   `_redirects` Cloudflare).

### 10.5 Domain custom & cookie

Sangat disarankan memakai satu registrable domain:

- Pages: `app.domain.com`
- Render: `api.domain.com`

Keduanya same-site, sehingga cookie bisa `SameSite=Lax` dan tidak terkena
pemblokiran cookie pihak ketiga. Jika memakai `*.pages.dev` + `*.onrender.com`,
wajib `SameSite=None; Secure` dan sebagian browser (Safari/Chrome) bisa
memblokir cookie sehingga login tampak berhasil tetapi langsung 401.

### 10.6 Checklist deployment

- [ ] `DATABASE_URL` memakai pooler, `DIRECT_URL` direct/session pooler
- [ ] `JWT_SECRET` acak ≥ 32 karakter
- [ ] `CORS_ORIGIN` persis domain frontend (tanpa trailing slash)
- [ ] Cookie `SameSite=None` + `Secure` untuk beda site, atau `Lax` untuk domain custom
- [ ] Bucket Supabase privat
- [ ] `STORAGE_DRIVER=supabase` dan service role key hanya di backend
- [ ] Migration + migrasi data sudah dijalankan
- [ ] `frontend/public/_redirects` ikut ter-build di `dist`
- [ ] Login, upload, gambar, download ZIP, hapus foto/album diuji di produksi

---

## 11. Testing

### Backend

```bash
cd backend
cp .env.test.example .env.test   # Windows: Copy-Item .env.test.example .env.test
# sesuaikan TEST_DATABASE_URL ke database test (mis. 506_test)
```

Terapkan migrasi ke database test (bukan database utama), lalu jalankan test:

```bash
# PowerShell
$env:DATABASE_URL = "postgresql://postgres:PASSWORD@127.0.0.1:5432/506_test"
npx prisma migrate deploy
npm test
```

```bash
# Bash / macOS / Linux
DATABASE_URL="postgresql://postgres:PASSWORD@127.0.0.1:5432/506_test" npx prisma migrate deploy
npm test
```

Test mencakup:

- login benar/salah, cookie httpOnly, remember, logout, hash `$2y$`
- CRUD album, validasi, kepemilikan album
- upload foto, magic-byte validation, serve gambar, download satu/ZIP
- hapus foto/bulk dan pembersihan file storage
- home, statistik, timeline

### Frontend

```bash
cd frontend
npm test
npm run build
```

### Manual

Gunakan checklist lengkap di [`MIGRATION_PLAN.md`](./MIGRATION_PLAN.md) bagian 11
(auth, album, foto, timeline, UI responsif, storage, deployment).

---

## 12. Troubleshooting

| Gejala | Penyebab / solusi |
|---|---|
| `P1001: Can't reach database` | Cek host/port/password, SSL Supabase, IP allowlist |
| `too many connections` | Pakai pooler `?pgbouncer=true&connection_limit=1` |
| `Prisma Client did not initialize` | Jalankan `npx prisma generate` saat build |
| Login sukses tapi langsung 401 | Cookie diblokir; cek `SameSite`, `Secure`, CORS credentials |
| CORS error | `CORS_ORIGIN` harus persis origin frontend |
| Upload 413 | Naikkan batas reverse proxy/Express atau turunkan `MAX_FILE_SIZE_MB` |
| Gambar 404 | File tidak ada di storage; cek `path` dan bucket/key |
| ZIP gagal/timeout | Terlalu besar atau RAM terbatas; kurangi jumlah/ukuran foto |
| `$2y$` tidak dikenali | Gunakan bcryptjs (sudah dipakai); jangan ganti ke library lain |
| Tanggal bergeser | Frontend memformat date-only dengan UTC; jangan pakai `toLocaleDateString` lokal |

---

## 13. Batasan yang Diketahui

- Registrasi publik, role/permission, dan reset password tidak ada di proyek
  Laravel asli, jadi tidak ditambahkan.
- `sessions`, `cache`, `jobs`, dan `failed_jobs` Laravel tidak dimigrasikan karena
  merupakan infrastruktur framework; digantikan JWT dan deployment terpisah.
- `password_reset_tokens` dibuat untuk kompatibilitas skema, belum ada endpoint.
- Rate limit in-memory tidak shared antar instance.
- File lama yang hilang tidak dapat dipulihkan oleh script; hanya dilaporkan.
- Orientasi EXIF tidak diubah otomatis (parity dengan versi Laravel).

---

## 14. Lisensi & Arsip

Kode migrasi ini dibuat untuk kebutuhan privat pemilik proyek 506.
Source Laravel asli tersedia di `laravel-original/` untuk audit dan rollback.
