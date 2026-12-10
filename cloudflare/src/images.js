// Upload, penyajian gambar, dan ZIP untuk Worker 506.
import { zipSync } from 'fflate';
import { seedImages } from '../seed/images.js';
import { HttpError } from './http.js';

const MIME = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

const MAX_TOTAL_OVERHEAD = 2 * 1024 * 1024;

function intEnv(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function maxFileSizeMb(env) {
  return intEnv(env.MAX_FILE_SIZE_MB, 10);
}

export function maxFilesPerUpload(env) {
  return intEnv(env.MAX_FILES_PER_UPLOAD, 10);
}

export function maxTotalMb(env) {
  return intEnv(env.MAX_TOTAL_MB, 60);
}

function base64ToBytes(value) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

export function detectImage(bytes) {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mime: 'image/jpeg', ext: 'jpg' };
  }

  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: 'png' };
  }

  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { mime: 'image/webp', ext: 'webp' };
  }

  return null;
}

export function mimeForPath(pathValue) {
  const ext = String(pathValue || '').split('.').pop().toLowerCase();
  return MIME[ext] || 'application/octet-stream';
}

export function slugify(value, maxLength = 60) {
  const slug = String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return slug.slice(0, maxLength).replace(/-+$/g, '');
}

function uniqueFilename(base, extension, usedNames) {
  let name = `${base}.${extension}`;
  let counter = 2;

  while (usedNames.has(name)) {
    name = `${base}-${counter}.${extension}`;
    counter += 1;
  }

  usedNames.add(name);
  return name;
}

function baseName(photo) {
  if (photo.caption) {
    const slug = slugify(photo.caption, 60);
    if (slug) return slug;
  }
  return `foto-${photo.id}`;
}

function extensionOf(photo) {
  return String(photo.path || '').split('.').pop().toLowerCase() || 'jpg';
}

export function singleDownloadName(photo) {
  return `${baseName(photo)}.${extensionOf(photo)}`;
}

export function albumZipName(album) {
  const slug = slugify(album.title, 80) || 'album';
  return `album-${slug}.zip`;
}

export function contentDisposition(filename) {
  const ascii = filename.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}

export async function readUploadForm(request, env) {
  const maxFiles = maxFilesPerUpload(env);
  const maxBytes = maxFileSizeMb(env) * 1024 * 1024;
  const totalLimit = maxTotalMb(env) * 1024 * 1024;
  const contentLength = Number(request.headers.get('content-length') || 0);

  if (contentLength > totalLimit + MAX_TOTAL_OVERHEAD) {
    throw new HttpError(413, `Total ukuran upload maksimal ${maxTotalMb(env)} MB.`);
  }

  let form;
  try {
    form = await request.formData();
  } catch {
    throw new HttpError(400, 'Upload tidak valid.');
  }

  const files = form.getAll('photos').filter((item) => typeof item !== 'string');
  if (!files.length) throw new HttpError(422, 'Pilih minimal satu foto.');
  if (files.length > maxFiles) {
    throw new HttpError(422, `Maksimal ${maxFiles} foto sekali unggah.`);
  }

  const captions = form.getAll('captions').map((item) => String(item));
  const takenAt = form.getAll('takenAt').map((item) => String(item));
  const prepared = [];
  let totalBytes = 0;

  for (let index = 0; index < files.length; index += 1) {
    const file = files[index];

    totalBytes += Number(file.size) || 0;
    if (totalBytes > totalLimit) {
      throw new HttpError(413, `Total ukuran upload maksimal ${maxTotalMb(env)} MB.`);
    }

    if (file.size > maxBytes) {
      throw new HttpError(413, `Setiap foto maksimal ${maxFileSizeMb(env)} MB.`);
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const detected = detectImage(bytes);
    if (!detected) {
      throw new HttpError(422, 'Gunakan format JPG, PNG, atau WEBP.');
    }

    const date = takenAt[index];
    prepared.push({
      bytes,
      mime: detected.mime,
      ext: detected.ext,
      caption: captions[index]?.trim() ? captions[index].trim().slice(0, 500) : null,
      takenAt: date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null,
    });
  }

  return prepared;
}

export async function putImage(env, key, bytes) {
  await env.SITE.put(key, bytes);
}

export async function getImage(env, key) {
  const stored = await env.SITE.get(key, { type: 'arrayBuffer' });
  if (stored) return new Uint8Array(stored);

  const seed = seedImages[key];
  if (seed) return base64ToBytes(seed);

  return null;
}

export async function deleteImage(env, key) {
  if (String(key).startsWith('uploads/')) {
    await env.SITE.delete(key);
  }
}

export function imageResponse(bytes, key) {
  return new Response(bytes, {
    headers: {
      'Content-Type': mimeForPath(key),
      'Content-Length': String(bytes.length),
      'Cache-Control': 'private, max-age=86400',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export async function zipResponse(env, album, photos) {
  const entries = {};
  const usedNames = new Set();

  for (let index = 0; index < photos.length; index += 1) {
    const photo = photos[index];
    const bytes = await getImage(env, photo.path);
    if (!bytes) {
      throw new HttpError(404, 'File foto tidak ditemukan di storage.');
    }

    const base = `${String(index + 1).padStart(3, '0')}-${baseName(photo)}`;
    entries[uniqueFilename(base, extensionOf(photo), usedNames)] = bytes;
  }

  const zipped = zipSync(entries, { level: 9 });

  return new Response(zipped, {
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': contentDisposition(albumZipName(album)),
      'Cache-Control': 'no-store',
    },
  });
}
