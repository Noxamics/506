// Export data PostgreSQL 506 ke seed Cloudflare Worker (state.json + images.js).
// Jalankan dari root repo:
//   SEED_DATABASE_URL=postgresql://... node cloudflare/scripts/export-seed.mjs --force
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from 'pg';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '../..');
const seedDir = path.resolve(here, '../seed');
const stateFile = path.join(seedDir, 'state.json');
const imagesFile = path.join(seedDir, 'images.js');
const force = process.argv.includes('--force');

if (!force && (fs.existsSync(stateFile) || fs.existsSync(imagesFile))) {
  console.error('Seed sudah ada. Tambahkan --force untuk menimpa.');
  process.exit(1);
}

const databaseUrl =
  process.env.SEED_DATABASE_URL ||
  process.env.SOURCE_DATABASE_URL ||
  'postgresql://postgres:postgres@127.0.0.1:5432/506_new';

function readPassword() {
  if (process.env.ADMIN_PASSWORD) return process.env.ADMIN_PASSWORD;

  const authFile = path.resolve(repoRoot, '../Auth 506.txt');
  if (!fs.existsSync(authFile)) {
    throw new Error('ADMIN_PASSWORD tidak diisi dan Auth 506.txt tidak ditemukan.');
  }

  const text = fs.readFileSync(authFile, 'utf8');
  const match = /'password'\s*=>\s*'([^']+)'/.exec(text);
  if (!match) throw new Error("Baris 'password' tidak ditemukan di Auth 506.txt.");
  return match[1];
}

function iso(value) {
  return value ? new Date(value).toISOString() : null;
}

function dateOnly(value) {
  if (!value) return null;
  return new Date(value).toISOString().slice(0, 10);
}

function number(value) {
  return value === null || value === undefined ? null : Number(value);
}

function findImage(photoPath) {
  const candidates = [
    path.resolve(repoRoot, 'backend/uploads', photoPath),
    path.resolve(repoRoot, 'laravel-original/storage/app/private', photoPath),
    path.resolve(repoRoot, 'backend/uploads/archive', photoPath.replace(/^archive\//, '')),
  ];

  return candidates.find((candidate) => fs.existsSync(candidate)) || null;
}

async function main() {
  const password = readPassword();
  const salt = crypto.randomBytes(16).toString('base64');
  const iterations = Number(process.env.SEED_PBKDF2_ITERATIONS || 1000);
  const hash = crypto
    .pbkdf2Sync(password, Buffer.from(salt, 'base64'), iterations, 32, 'sha256')
    .toString('base64');

  const client = new Client({ connectionString: databaseUrl });
  await client.connect();

  try {
    const users = await client.query('select * from users order by id');
    const albums = await client.query('select * from albums order by id');
    const photos = await client.query('select * from photos order by id');

    if (!users.rows.length) throw new Error('Tabel users kosong.');

    const state = {
      version: 1,
      users: users.rows.map((row) => ({
        id: number(row.id),
        name: row.name,
        email: row.email,
        emailVerifiedAt: iso(row.email_verified_at),
        password: { scheme: 'pbkdf2-sha256', iterations, salt, hash },
        passwordBcrypt: row.password,
        createdAt: iso(row.created_at),
        updatedAt: iso(row.updated_at),
      })),
      albums: albums.rows.map((row) => ({
        id: number(row.id),
        userId: number(row.user_id),
        title: row.title,
        description: row.description ?? null,
        memoryDate: dateOnly(row.memory_date),
        isFeatured: Boolean(row.is_featured),
        createdAt: iso(row.created_at),
        updatedAt: iso(row.updated_at),
      })),
      photos: photos.rows.map((row) => ({
        id: number(row.id),
        albumId: number(row.album_id),
        path: row.path,
        caption: row.caption ?? null,
        takenAt: dateOnly(row.taken_at),
        sortOrder: Number(row.sort_order) || 0,
        createdAt: iso(row.created_at),
        updatedAt: iso(row.updated_at),
      })),
      counters: {
        album: Math.max(0, ...albums.rows.map((row) => Number(row.id))) + 1,
        photo: Math.max(0, ...photos.rows.map((row) => Number(row.id))) + 1,
      },
    };

    const images = {};
    const missing = [];

    for (const photo of state.photos) {
      const file = findImage(photo.path);
      if (!file) {
        missing.push(photo.path);
        continue;
      }
      images[photo.path] = fs.readFileSync(file).toString('base64');
    }

    fs.mkdirSync(seedDir, { recursive: true });
    fs.writeFileSync(stateFile, `${JSON.stringify(state, null, 2)}\n`);
    fs.writeFileSync(
      imagesFile,
      `// Base64 gambar seed. Dibuat oleh cloudflare/scripts/export-seed.mjs.\nexport const seedImages = ${JSON.stringify(images, null, 2)};\n`,
    );

    console.log(`Seed ditulis: ${state.users.length} user, ${state.albums.length} album, ${state.photos.length} foto.`);
    console.log(`Gambar: ${Object.keys(images).length} tersedia, ${missing.length} hilang.`);
    if (missing.length) console.log(`Hilang: ${missing.join(', ')}`);
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
