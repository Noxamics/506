// E2E manual Worker 506. Jalankan setelah `wrangler dev --local --port 8788`.
//   node cloudflare/tests/e2e.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const base = process.env.WORKER_URL || 'http://127.0.0.1:8788';
const authFile = path.resolve(here, '../../../Auth 506.txt');

function password() {
  if (process.env.ADMIN_PASSWORD) return process.env.ADMIN_PASSWORD;
  const text = fs.readFileSync(authFile, 'utf8');
  const match = /'password'\s*=>\s*'([^']+)'/.exec(text);
  if (!match) throw new Error('Password tidak ditemukan.');
  return match[1];
}

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

let cookie = '';
let failures = 0;

function check(name, condition, detail = '') {
  if (condition) {
    console.log(`  ok  ${name}`);
  } else {
    failures += 1;
    console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

async function request(method, url, options = {}) {
  const headers = new Headers(options.headers || {});
  if (cookie) headers.set('cookie', cookie);

  const response = await fetch(base + url, { ...options, method, headers });
  const setCookie = response.headers.get('set-cookie');
  if (setCookie) cookie = setCookie.split(';')[0];
  return response;
}

async function jsonRequest(method, url, body) {
  const response = await request(method, url, {
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  return { response, data };
}

async function upload(albumId, name = 'foto.png') {
  const form = new FormData();
  form.append('photos', new Blob([PNG], { type: 'image/png' }), name);
  return request('POST', `/api/albums/${albumId}/photos`, { body: form });
}

async function main() {
  console.log(`Worker: ${base}`);

  let result = await request('GET', '/api/health');
  check('health 200', result.status === 200);

  result = await jsonRequest('POST', '/api/auth/login', {
    email: 'we@506.us',
    password: 'salah',
  });
  check('login salah 401', result.response.status === 401, String(result.response.status));

  result = await jsonRequest('POST', '/api/auth/login', {
    email: 'we@506.us',
    password: password(),
    remember: true,
  });
  check('login benar 200', result.response.status === 200, JSON.stringify(result.data));
  check('cookie 506_token', cookie.startsWith('506_token='), cookie.slice(0, 20));

  result = await jsonRequest('GET', '/api/auth/me');
  check('me 200', result.response.status === 200 && result.data?.user?.email === 'we@506.us');

  result = await jsonRequest('GET', '/api/albums');
  const initialAlbums = result.data?.albums?.length ?? 0;
  check('albums 200', result.response.status === 200 && initialAlbums >= 2, String(initialAlbums));

  result = await jsonRequest('GET', '/api/home');
  check(
    'home 200',
    result.response.status === 200 &&
      result.data?.albumCount === initialAlbums &&
      Array.isArray(result.data?.recentPhotos),
  );

  result = await jsonRequest('GET', '/api/timeline');
  check(
    'timeline 200',
    result.response.status === 200 && Array.isArray(result.data?.groups) && result.data.total >= 3,
  );

  const seedImage = await request('GET', '/api/albums/1/photos/1/image');
  check(
    'gambar seed 200',
    seedImage.status === 200 && seedImage.headers.get('content-type') === 'image/jpeg',
  );

  result = await jsonRequest('POST', '/api/albums', {
    title: 'E2E Worker',
    description: 'Album uji otomatis',
    memoryDate: '2026-12-10',
    isFeatured: true,
  });
  check('buat album 201', result.response.status === 201, JSON.stringify(result.data));
  const albumId = result.data?.album?.id;

  let uploadResult = await upload(albumId, 'satu.png');
  let uploadData = await uploadResult.json();
  check('upload foto 201', uploadResult.status === 201, JSON.stringify(uploadData));
  const firstPhotoId = uploadData?.photos?.[0]?.id;

  const image = await request('GET', `/api/albums/${albumId}/photos/${firstPhotoId}/image`);
  check(
    'gambar upload 200',
    image.status === 200 && image.headers.get('content-type') === 'image/png',
  );

  result = await jsonRequest('GET', `/api/albums/${albumId}`);
  check(
    'detail album berisi foto',
    result.response.status === 200 && result.data?.album?.photos?.length === 1,
  );

  const single = await request('POST', `/api/albums/${albumId}/photos/download`, {
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ photoIds: [firstPhotoId] }),
  });
  check(
    'unduh satu foto',
    single.status === 200 && (single.headers.get('content-disposition') || '').includes('.png'),
  );

  uploadResult = await upload(albumId, 'dua.png');
  uploadData = await uploadResult.json();
  const secondPhotoId = uploadData?.photos?.[0]?.id;

  const zip = await request('POST', `/api/albums/${albumId}/photos/download`, {
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ photoIds: [firstPhotoId, secondPhotoId] }),
  });
  const zipBytes = new Uint8Array(await zip.arrayBuffer());
  check(
    'unduh ZIP',
    zip.status === 200 && zipBytes[0] === 0x50 && zipBytes[1] === 0x4b,
  );

  result = await jsonRequest('DELETE', `/api/albums/${albumId}/photos/${firstPhotoId}`);
  check('hapus foto', result.response.status === 200);

  result = await jsonRequest('DELETE', `/api/albums/${albumId}`);
  check('hapus album', result.response.status === 200);

  result = await jsonRequest('GET', `/api/albums/${albumId}`);
  check('album terhapus 404', result.response.status === 404);

  const deepLink = await request('GET', '/albums/3');
  const html = await deepLink.text();
  check(
    'deep link SPA',
    deepLink.status === 200 && html.includes('<div id="root">'),
  );

  result = await jsonRequest('GET', '/api/tidak-ada');
  check('endpoint tidak ada 404 JSON', result.response.status === 404 && Boolean(result.data?.message));

  result = await jsonRequest('POST', '/api/auth/logout');
  check('logout 200', result.response.status === 200);
  cookie = '';
  result = await jsonRequest('GET', '/api/auth/me');
  check('me setelah logout 401', result.response.status === 401);

  if (failures) {
    console.error(`\n${failures} pemeriksaan gagal.`);
    process.exit(1);
  }

  console.log('\nSemua pemeriksaan Worker lulus.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
