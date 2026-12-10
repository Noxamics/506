# 506 — Arsip Kecil Kita

Aplikasi arsip kenangan privat yang dimigrasikan dari Laravel + Blade menjadi
**React (Vite) + Cloudflare Worker + Cloudflare KV**.

- Frontend: React 19, Vite, React Router, Axios
- Backend produksi: **Cloudflare Worker** (`cloudflare/src/worker.js`)
- Database & metadata: **Cloudflare KV** (satu dokumen JSON)
- Penyimpanan foto: **Cloudflare KV** (foto privat, diakses lewat API ber-auth)
- Deployment: **satu Worker Cloudflare** yang menyajikan build React dan API
- Backend Express + Prisma + PostgreSQL tetap disimpan di `backend/` untuk
  development lokal/referensi, tetapi **tidak dipakai di produksi**

Source Laravel asli tetap disimpan di `laravel-original/` dan tidak diubah.

---

## 1. Arsitektur

```
Browser
  │  HTTPS, cookie httpOnly 506_token
  ▼
Cloudflare Worker (506-archive)
  ├─ menyajikan frontend/dist (React SPA)
  ├─ /api/*  → API arsip
  ├─ state  → KV binding SITE (users, albums, photos)
  └─ foto   → KV (uploads/...) atau gambar seed yang dibundel
```

Karena frontend dan API berada di origin yang sama:

- `VITE_API_URL` boleh kosong (`/api`).
- Tidak ada CORS atau cookie lintas domain.
- Cookie cukup `SameSite=Lax`.

---

## 2. Struktur Proyek

```
506/
├── frontend/                 React + Vite (build ke frontend/dist)
│   ├── src/
│   └── vite.config.js
│
├── cloudflare/
│   ├── src/
│   │   ├── worker.js         entrypoint Worker + routing API
│   │   ├── auth.js           PBKDF2/bcrypt, cookie, session HMAC
│   │   ├── state.js          baca/tulis state ke KV
│   │   ├── images.js         upload, magic bytes, gambar, ZIP
│   │   ├── serializers.js    bentuk JSON yang sama dengan backend lama
│   │   ├── validators.js     validasi request
│   │   └── http.js           helper response/error
│   ├── seed/
│   │   ├── state.json        data awal (user, album, foto)
│   │   └── images.js         gambar seed dalam base64
│   ├── scripts/
│   │   ├── export-seed.mjs   export PostgreSQL → seed KV
│   │   └── create-kv.mjs     buat KV namespace + update wrangler.jsonc
│   └── tests/
│       ├── core.test.js      unit test auth/serializer/validasi
│       └── e2e.mjs           uji end-to-end Worker lokal
│
├── backend/                  Express + Prisma (lokal/referensi, tidak deploy)
├── laravel-original/         arsip source Laravel (referensi)
├── wrangler.jsonc            konfigurasi Worker, assets, KV
├── .dev.vars.example         contoh secret untuk `wrangler dev`
├── MIGRATION_PLAN.md
└── README.md
```

---

## 3. Prasyarat

- Node.js **20+** (disarankan 22/24)
- npm 10+
- Akun Cloudflare (Workers Free sudah cukup untuk KV + Worker)
- Git (opsional; deploy bisa langsung dari mesin lokal)
- PostgreSQL lokal hanya jika ingin menjalankan backend Express lama atau
  mengekspor ulang seed dari database lama

---

## 4. Menjalankan Lokal

### 4.1 Mode Worker (produksi mirror)

```bash
npm install
npm run build
cp .dev.vars.example .dev.vars   # Windows: Copy-Item .dev.vars.example .dev.vars
```

Edit `.dev.vars`, minimal:

```env
AUTH_SECRET=secret-acak-minimal-32-karakter
AUTH_COOKIE_SECURE=false
AUTH_COOKIE_SAMESITE=Lax
AUTH_STRICT=false
```

Jalankan:

```bash
npm run dev:worker
# http://127.0.0.1:8788
# health: http://127.0.0.1:8788/api/health
```

`wrangler dev` memakai KV lokal (Miniflare). Data awal diambil dari
`cloudflare/seed/state.json` pada request pertama, lalu disimpan di KV lokal.

### 4.2 Mode React + Express lama (opsional)

Masih berguna untuk membandingkan perilaku atau mengembangkan backend lama.

```bash
# terminal 1
cd backend
npm install
cp .env.example .env
npx prisma generate
npx prisma migrate deploy
npm run dev

# terminal 2
cd frontend
npm install
npm run dev
```

Backend lama berjalan di `http://localhost:4000`, frontend di
`http://localhost:5173`, dan Vite mem-proxy `/api` ke backend.

### 4.3 Login

Gunakan akun yang sudah ada di seed. Password lama tetap berlaku. Jangan
menaruh password di README, source, atau commit.

---

## 5. Environment

### 5.1 Worker (`wrangler.jsonc` + secret)

| Variable | Wajib | Default | Keterangan |
|---|---|---|---|
| `AUTH_SECRET` | ya | — | Secret HMAC session, minimal 32 karakter |
| `AUTH_COOKIE_NAME` | tidak | `506_token` | Nama cookie |
| `AUTH_COOKIE_SAMESITE` | tidak | `Lax` | `Lax` karena frontend/API satu origin |
| `AUTH_COOKIE_SECURE` | tidak | `true` | `false` hanya untuk `wrangler dev` |
| `AUTH_STRICT` | tidak | `false` | `true` memakai bcrypt; butuh Workers Paid |
| `MAX_FILE_SIZE_MB` | tidak | `10` | Batas per foto |
| `MAX_FILES_PER_UPLOAD` | tidak | `10` | Batas jumlah foto per request |
| `MAX_TOTAL_MB` | tidak | `60` | Batas total upload per request |
| KV binding `SITE` | ya | — | Dibuat dengan `npm run cf:create-kv` |

Secret produksi:

```bash
npx wrangler secret put AUTH_SECRET
```

Jangan menaruh `AUTH_SECRET` di `wrangler.jsonc` atau frontend.

### 5.2 Frontend (`frontend/.env`)

| Variable | Wajib | Keterangan |
|---|---|---|
| `VITE_API_URL` | tidak | Kosongkan untuk origin yang sama (`/api`). Isi hanya jika API dipisah. |

---

## 6. API

Base URL produksi: `https://<worker-domain>/api`.
Semua endpoint selain login/health membutuhkan cookie `506_token` (atau header
`Authorization: Bearer <token>`).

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
| DELETE | `/albums/:albumId` | ya | Hapus album + foto + file KV |
| POST | `/albums/:albumId/photos` | ya | Multipart `photos[]` (maks 10 × 10 MB, total 60 MB) |
| GET | `/albums/:albumId/photos/:photoId/image` | ya | Stream gambar privat |
| POST | `/albums/:albumId/photos/download` | ya | Body `{ photoIds: [] }`; file atau ZIP |
| DELETE | `/albums/:albumId/photos/bulk` | ya | Body `{ photoIds: [] }` |
| DELETE | `/albums/:albumId/photos/:photoId` | ya | Hapus satu foto |

Contoh:

```bash
# login + simpan cookie
curl -c cookies.txt -X POST https://<worker-domain>/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"we@506.us","password":"PASSWORD_ANDA","remember":true}'

# list album
curl -b cookies.txt https://<worker-domain>/api/albums

# upload
curl -b cookies.txt -X POST https://<worker-domain>/api/albums/1/photos \
  -F "photos=@foto1.jpg" -F "photos=@foto2.jpg"

# unduh ZIP
curl -b cookies.txt -X POST https://<worker-domain>/api/albums/1/photos/download \
  -H "Content-Type: application/json" \
  -d '{"photoIds":[1,3]}' -o album.zip
```

### Format error

```json
{ "message": "Beri album ini sebuah judul." }
```

Status: `400` body tidak valid, `401` belum login, `403` bukan pemilik,
`404` tidak ditemukan, `413` file terlalu besar, `422` validasi,
`429` rate limit, `500` server.

---

## 7. Autentikasi & Keamanan

- Password default diverifikasi dengan **PBKDF2-SHA256 + salt** (1000 iterasi).
  Ini dipilih agar login tetap berjalan di **Workers Free** yang hanya punya
  CPU 10 ms; bcrypt cost 12 tidak cukup di paket gratis.
- `AUTH_STRICT=true` mengaktifkan verifikasi **bcrypt** memakai hash Laravel
  asli. Ini membutuhkan **Workers Paid** (CPU 30 detik).
- Session disimpan di **httpOnly cookie** `506_token`, ditandatangani HMAC-SHA256.
  Tidak ada token di localStorage.
- `remember` memperpanjang sesi menjadi 30 hari; tanpa remember 12 jam.
- Login dibatasi 10 percobaan / 10 menit per IP (in-memory per isolate).
- Semua akses album/foto diperiksa kepemilikannya (`user_id`).
- Upload divalidasi **magic bytes** (JPG/PNG/WEBP), bukan hanya MIME/ekstensi.
- Bucket tidak publik: foto hanya keluar lewat endpoint API ber-auth.
- Error produksi tidak membocorkan stack trace.

### Catatan keamanan

PBKDF2 1000 iterasi lebih lemah daripada bcrypt. Untuk arsip privat yang serius,
gunakan `AUTH_STRICT=true` + Workers Paid agar verifikasi memakai bcrypt.
KV tetap privat dan tidak dapat dibaca tanpa akses akun Cloudflare.

---

## 8. Data & Storage

### 8.1 Bentuk state

KV key `state` berisi satu dokumen:

```json
{
  "version": 1,
  "users": [],
  "albums": [],
  "photos": [],
  "counters": { "album": 4, "photo": 5 }
}
```

Foto seed disimpan sebagai base64 di `cloudflare/seed/images.js` dan disajikan
langsung oleh Worker (tidak masuk KV). Foto baru disimpan di KV dengan key
`uploads/{albumId}/{uuid}.{ext}`.

### 8.2 Mengekspor ulang seed dari PostgreSQL

Jika data lama berubah atau ingin memindahkan database lain:

```bash
SEED_DATABASE_URL=postgresql://postgres:PASSWORD@127.0.0.1:5432/506_new \
  npm run seed:cloudflare
```

Script akan menulis:

- `cloudflare/seed/state.json`
- `cloudflare/seed/images.js`

Password diambil dari `Auth 506.txt` (di luar repo) atau environment
`ADMIN_PASSWORD`. Password plaintext tidak ditulis ke seed.

### 8.3 Konsistensi KV

Cloudflare KV bersifat **eventually consistent** antar-lokasi. Worker memakai
cache in-memory 2 detik untuk request berurutan, tetapi setelah update dari
perangkat lain, perubahan bisa terlihat beberapa detik kemudian. Untuk
single-user ini biasanya tidak terasa. Jika butuh konsistensi kuat, ganti
metadata ke **D1** atau **Durable Object**.

### 8.4 Backup

KV tidak punya backup otomatis di paket gratis. Ekspor berkala:

```bash
npx wrangler kv key get state --binding SITE --remote > backup-state.json
```

Simpan file backup di tempat aman. Foto ada di KV dengan key `uploads/...`;
daftar key bisa dilihat lewat dashboard Cloudflare.

---

## 9. Deploy ke Cloudflare

Semua langkah dijalankan dari root repo.

### 9.1 Login dan buat KV

```bash
npx wrangler login
npm run cf:create-kv
```

Perintah kedua membuat namespace `SITE` dan menulis ID-nya ke
`wrangler.jsonc`. Alternatif manual:

```bash
npx wrangler kv namespace create SITE
# salin id ke "kv_namespaces" di wrangler.jsonc
```

### 9.2 Deploy pertama

```bash
npm run deploy
```

`npm run deploy` menjalankan build React lalu `wrangler deploy`. Pada tahap ini
Worker sudah terunggah, tetapi login belum bisa dipakai karena `AUTH_SECRET`
belum ada. Deploy pertama ini diperlukan agar Worker ada di akun Cloudflare.

### 9.3 Set secret

```bash
# buat secret acak (64 karakter hex)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

npx wrangler secret put AUTH_SECRET
# tempel hasil perintah pertama saat diminta
```

Secret langsung berlaku tanpa deploy ulang. Jika ingin mengganti secret nanti,
ulangi `wrangler secret put AUTH_SECRET` (semua sesi lama otomatis tidak valid).

> Jika `wrangler secret put` dijalankan sebelum Worker pernah di-deploy, Wrangler
> bisa menolak dengan "Worker not found". Jalankan `npm run deploy` lebih dulu.

### 9.4 Build dan deploy berikutnya

```bash
npm run deploy
```

Wrangler akan mengunggah Worker + `frontend/dist` sebagai assets. URL akan
terlihat seperti:

```
https://506-archive.<subdomain>.workers.dev
```

### 9.5 Verifikasi

- `https://<worker-domain>/api/health` → `{"status":"ok",...}`
- Buka `/`, login dengan akun lama.
- Refresh di `/albums/3` tidak 404 (SPA fallback dari assets binding).
- Upload foto, lihat gambar, unduh ZIP, hapus foto/album.
- Cek KV di dashboard Cloudflare: key `state` dan `uploads/...`.

### 9.6 Custom domain

Di dashboard Worker → **Settings → Domains & Routes** → tambahkan
`app.domain.com`. Karena frontend dan API satu Worker, cookie tetap
`SameSite=Lax` dan tidak ada CORS.

### 9.7 Setelah mengubah seed/data lama

```bash
SEED_DATABASE_URL=postgresql://... npm run seed:cloudflare
npm run build
npm run deploy
```

Seed hanya dipakai saat KV belum punya key `state`. Jika KV sudah berisi data,
seed baru tidak menimpa data yang sedang berjalan.

### 9.8 Paket gratis vs berbayar

| Fitur | Free | Paid |
|---|---|---|
| Worker + static assets | ya | ya |
| KV 1 GB / 100k read/hari | ya | kuota lebih besar |
| Login PBKDF2 | ya | ya |
| Login bcrypt (`AUTH_STRICT=true`) | tidak (CPU 10 ms) | ya (CPU 30 s) |
| Upload 10 × 10 MB | ya, total maks 60 MB | ya |
| ZIP beberapa foto | ya untuk jumlah kecil | lebih lega |

Jika login dengan `AUTH_STRICT=true` gagal/timeout di Free, kembalikan ke
`false` atau upgrade ke Workers Paid.

---

## 10. Testing

### Unit test Worker

```bash
npm run test:worker
```

Menguji PBKDF2, serializer, validasi, magic bytes, slug, dan content-disposition.

### E2E Worker lokal

```bash
npm run build
npm run dev:worker        # terminal 1
node cloudflare/tests/e2e.mjs   # terminal 2
```

E2E menguji health, login benar/salah, cookie, album, home, timeline, gambar
seed, upload, gambar upload, unduh satu, ZIP, hapus foto/album, SPA deep link,
endpoint 404, logout, dan sesi setelah logout.

### Backend Express lama

```bash
npm test
```

Test lama tetap tersedia selama `backend/.env.test` dan database test ada.

### Frontend

```bash
cd frontend
npm test
npm run build
```

---

## 11. Troubleshooting

| Gejala | Penyebab / solusi |
|---|---|
| `KV namespace not found` | Jalankan `npm run cf:create-kv` atau isi ID KV di `wrangler.jsonc` |
| `AUTH_SECRET belum diatur` | `npx wrangler secret put AUTH_SECRET` |
| Login 500 | Cek secret, KV binding, dan log `wrangler tail` |
| Login benar tapi langsung 401 | Cookie `Secure` di HTTP lokal; set `AUTH_COOKIE_SECURE=false` di `.dev.vars` |
| Perubahan tidak langsung terlihat | KV eventual consistency; tunggu beberapa detik atau baca ulang |
| Upload 413 | Total > 60 MB atau file > 10 MB; kecilkan file |
| Upload 422 | Format bukan JPG/PNG/WEBP atau magic bytes tidak cocok |
| ZIP gagal | Terlalu banyak/terlalu besar; kurangi jumlah foto |
| `bcrypt` timeout | Free plan; set `AUTH_STRICT=false` atau upgrade |
| Deep link 404 | Pastikan `assets.not_found_handling` tetap `single-page-application` |
| Data hilang setelah deploy | KV ter-reset/namespace salah; pulihkan dari backup `state` |
| Gambar seed 404 | `cloudflare/seed/images.js` tidak ikut ter-build; jalankan `npm run seed:cloudflare` |

---

## 12. Batasan yang Diketahui

- KV pada paket gratis dibatasi 1 GB dan 1000 write/hari.
- State disimpan sebagai satu dokumen; cocok untuk arsip pribadi kecil, bukan
  multi-user besar.
- KV eventual consistency; tidak ada transaksi lintas key.
- Rate limit in-memory hanya per isolate.
- ZIP dibuat di memori; tidak streaming.
- Password default PBKDF2 1000 iterasi; bcrypt hanya dengan Workers Paid.
- Backend Express/Prisma/Supabase tetap ada untuk referensi, tetapi bukan
  jalur produksi.
- Registrasi publik, role/permission, dan reset password tidak ada di aplikasi
  asli, jadi tidak ditambahkan.
