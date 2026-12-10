import path from 'node:path';
import archiver from 'archiver';
import { getObject } from './storageService.js';
import { slugify, uniqueFilename } from '../utils/filename.js';

function extensionOf(photo) {
  return path.extname(photo.path || '').replace('.', '').toLowerCase() || 'jpg';
}

function baseName(photo) {
  if (photo.caption) {
    const slug = slugify(photo.caption, 60);
    if (slug) return slug;
  }
  return `foto-${photo.id}`;
}

export function singleDownloadName(photo) {
  return `${baseName(photo)}.${extensionOf(photo)}`;
}

function zipEntryName(photo, position, usedNames) {
  const base = `${String(position + 1).padStart(3, '0')}-${baseName(photo)}`;
  return uniqueFilename(base, extensionOf(photo), usedNames);
}

export function albumZipName(album) {
  const slug = slugify(album.title, 80) || 'album';
  return `album-${slug}.zip`;
}

export async function buildZip(res, album, photos, next) {
  const archive = archiver('zip', { zlib: { level: 9 } });

  archive.on('warning', (error) => {
    if (error.code !== 'ENOENT') console.error('[zip] warning:', error.message);
  });

  archive.on('error', (error) => {
    if (!res.headersSent) {
      next(error);
    } else {
      res.destroy(error);
    }
  });

  res.set('Content-Type', 'application/zip');
  res.set('Content-Disposition', `attachment; filename="${albumZipName(album)}"`);

  archive.pipe(res);

  const usedNames = new Set();

  for (let index = 0; index < photos.length; index += 1) {
    const photo = photos[index];
    const buffer = await getObject(photo.path);
    archive.append(buffer, { name: zipEntryName(photo, index, usedNames) });
  }

  await archive.finalize();
}
