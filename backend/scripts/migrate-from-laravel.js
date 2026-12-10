import fs from 'node:fs/promises';
import path from 'node:path';
import mime from 'mime-types';
import { PrismaClient } from '@prisma/client';
import { putObject } from '../src/services/storageService.js';

const prisma = new PrismaClient();
const dryRun = process.argv.includes('--dry-run');
const skipFiles = process.argv.includes('--skip-files');
const sourceUrl = process.env.SOURCE_DATABASE_URL || process.env.DATABASE_URL;
const storageRoot = path.resolve(
  process.env.LARAVEL_STORAGE_PATH || '../laravel-original/storage/app/private',
);

function dateOnly(value) {
  if (value === null || value === undefined || value === '') return null;

  if (typeof value === 'string') {
    const match = value.match(/^(\d{4}-\d{2}-\d{2})/);
    if (match) return new Date(`${match[1]}T00:00:00.000Z`);
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
}

function timestamp(value) {
  if (value === null || value === undefined || value === '') return null;

  if (value instanceof Date) return value;
  if (typeof value === 'string' && !/[zZ]|[+-]\d{2}:?\d{2}$/.test(value)) {
    const normalized = value.includes('T') ? value : value.replace(' ', 'T');
    return new Date(`${normalized}Z`);
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function bool(value) {
  return value === true || value === 1 || value === '1' || value === 't' || value === 'true';
}

function normalizeRow(row) {
  return Object.fromEntries(
    Object.entries(row).map(([key, value]) => [
      key,
      typeof value === 'bigint' ? value : value,
    ]),
  );
}

async function readSqlite(file) {
  let DatabaseSync;
  try {
    ({ DatabaseSync } = await import('node:sqlite'));
  } catch {
    throw new Error(
      'Sumber SQLite membutuhkan Node.js 22+ (modul node:sqlite). ' +
        'Alternatif: set SOURCE_DATABASE_URL ke PostgreSQL Laravel.',
    );
  }

  const db = new DatabaseSync(file, { readOnly: true });
  const read = (sql) => db.prepare(sql).all().map(normalizeRow);

  const data = {
    users: read('SELECT * FROM users ORDER BY id'),
    albums: read('SELECT * FROM albums ORDER BY id'),
    photos: read('SELECT * FROM photos ORDER BY id'),
  };

  db.close();
  return data;
}

async function readPostgres(url) {
  const { default: pg } = await import('pg');
  // `timestamp without time zone` harus dibaca sebagai string mentah. Parser
  // bawaan pg mengonversinya memakai zona waktu mesin sehingga wall-clock
  // bergeser saat ditulis ulang oleh Prisma.
  pg.types.setTypeParser(1114, (value) => value);

  const client = new pg.Client({ connectionString: url });
  await client.connect();

  try {
    await client.query("SET TIME ZONE 'UTC'");

    const users = await client.query('SELECT * FROM users ORDER BY id');
    const albums = await client.query('SELECT * FROM albums ORDER BY id');
    const photos = await client.query('SELECT * FROM photos ORDER BY id');

    return {
      users: users.rows,
      albums: albums.rows,
      photos: photos.rows,
    };
  } finally {
    await client.end();
  }
}

async function readSource() {
  if (!sourceUrl) {
    throw new Error('SOURCE_DATABASE_URL wajib diisi (PostgreSQL atau path file SQLite).');
  }

  if (/^postgres(ql)?:\/\//i.test(sourceUrl)) {
    return readPostgres(sourceUrl);
  }

  const sqlitePath = path.resolve(sourceUrl);
  await fs.access(sqlitePath);
  return readSqlite(sqlitePath);
}

async function copyPhotoFiles(photos) {
  let copied = 0;
  let missing = 0;

  for (const photo of photos) {
    const sourceFile = path.join(storageRoot, photo.path);

    try {
      const buffer = await fs.readFile(sourceFile);
      const contentType = mime.lookup(photo.path) || 'application/octet-stream';

      if (!dryRun) {
        await putObject(photo.path, buffer, contentType, true);
      }

      copied += 1;
    } catch (error) {
      if (error?.code === 'ENOENT') {
        missing += 1;
        console.warn(`[warning] File tidak ditemukan: ${sourceFile}`);
      } else {
        throw error;
      }
    }
  }

  return { copied, missing };
}

async function resetSequences() {
  const tables = ['users', 'albums', 'photos'];

  for (const table of tables) {
    await prisma.$executeRawUnsafe(
      `SELECT setval(pg_get_serial_sequence('${table}', 'id'), ` +
        `COALESCE((SELECT MAX(id) FROM ${table}), 1), ` +
        `(SELECT COUNT(*) FROM ${table}) > 0)`,
    );
  }
}

function redactUrl(url) {
  return String(url).replace(/:\/\/([^:/@]+):[^@]*@/, '://$1:***@');
}

async function main() {
  console.log('Sumber data :', redactUrl(sourceUrl));
  console.log('Storage     :', process.env.STORAGE_DRIVER || 'local', storageRoot);
  console.log('Mode        :', dryRun ? 'DRY RUN' : 'WRITE');

  const data = await readSource();
  console.log(
    `Ditemukan: ${data.users.length} user, ${data.albums.length} album, ${data.photos.length} foto.`,
  );

  if (!dryRun) {
    for (const user of data.users) {
      await prisma.user.upsert({
        where: { id: BigInt(user.id) },
        update: {
          name: user.name,
          email: user.email,
          emailVerifiedAt: timestamp(user.email_verified_at),
          password: user.password,
          createdAt: timestamp(user.created_at),
          updatedAt: timestamp(user.updated_at),
        },
        create: {
          id: BigInt(user.id),
          name: user.name,
          email: user.email,
          emailVerifiedAt: timestamp(user.email_verified_at),
          password: user.password,
          createdAt: timestamp(user.created_at),
          updatedAt: timestamp(user.updated_at),
        },
      });
    }

    for (const album of data.albums) {
      await prisma.album.upsert({
        where: { id: BigInt(album.id) },
        update: {
          userId: BigInt(album.user_id),
          title: album.title,
          description: album.description,
          memoryDate: dateOnly(album.memory_date),
          isFeatured: bool(album.is_featured),
          createdAt: timestamp(album.created_at),
          updatedAt: timestamp(album.updated_at),
        },
        create: {
          id: BigInt(album.id),
          userId: BigInt(album.user_id),
          title: album.title,
          description: album.description,
          memoryDate: dateOnly(album.memory_date),
          isFeatured: bool(album.is_featured),
          createdAt: timestamp(album.created_at),
          updatedAt: timestamp(album.updated_at),
        },
      });
    }

    for (const photo of data.photos) {
      await prisma.photo.upsert({
        where: { id: BigInt(photo.id) },
        update: {
          albumId: BigInt(photo.album_id),
          path: photo.path,
          caption: photo.caption,
          takenAt: dateOnly(photo.taken_at),
          sortOrder: Number(photo.sort_order) || 0,
          createdAt: timestamp(photo.created_at),
          updatedAt: timestamp(photo.updated_at),
        },
        create: {
          id: BigInt(photo.id),
          albumId: BigInt(photo.album_id),
          path: photo.path,
          caption: photo.caption,
          takenAt: dateOnly(photo.taken_at),
          sortOrder: Number(photo.sort_order) || 0,
          createdAt: timestamp(photo.created_at),
          updatedAt: timestamp(photo.updated_at),
        },
      });
    }

    await resetSequences();
  }

  if (!skipFiles) {
    const result = await copyPhotoFiles(data.photos);
    console.log(`File disalin: ${result.copied}, tidak ditemukan: ${result.missing}.`);
  }

  console.log(dryRun ? 'Dry run selesai. Tidak ada data yang ditulis.' : 'Migrasi data selesai.');
}

main()
  .catch((error) => {
    console.error('[migrasi] Gagal:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
