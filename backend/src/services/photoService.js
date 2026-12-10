import { randomUUID } from 'node:crypto';
import { fileTypeFromBuffer } from 'file-type';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { startOfDayUtc } from '../utils/date.js';
import { getOwnedAlbum } from './albumService.js';
import { putObject, removeObjects } from './storageService.js';

const ALLOWED_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const photoOrder = [{ takenAt: 'asc' }, { id: 'asc' }];

export async function listPhotos(albumId, userId) {
  await getOwnedAlbum(albumId, userId);

  return prisma.photo.findMany({
    where: { albumId },
    orderBy: photoOrder,
  });
}

export async function createPhotos({ albumId, userId, files, captions = [], takenAt = [] }) {
  const album = await getOwnedAlbum(albumId, userId);

  if (!files.length) {
    throw new AppError(422, 'Pilih minimal satu foto.');
  }

  if (files.length > env.maxFilesPerUpload) {
    throw new AppError(422, `Maksimal ${env.maxFilesPerUpload} foto sekali unggah.`);
  }

  const maxSort = await prisma.photo.aggregate({
    where: { albumId },
    _max: { sortOrder: true },
  });

  let sortOrder = (maxSort._max.sortOrder ?? -1) + 1;
  const prepared = [];
  const uploadedKeys = [];

  try {
    for (let index = 0; index < files.length; index += 1) {
      const file = files[index];

      if (file.size > env.maxFileSizeMb * 1024 * 1024) {
        throw new AppError(422, `Setiap foto maksimal ${env.maxFileSizeMb} MB.`);
      }

      const detected = await fileTypeFromBuffer(file.buffer);
      const extension = detected ? ALLOWED_TYPES[detected.mime] : null;

      if (!extension) {
        throw new AppError(422, 'Gunakan format JPG, PNG, atau WEBP.');
      }

      const key = `archive/${album.id}/${randomUUID()}.${extension}`;
      await putObject(key, file.buffer, detected.mime);
      uploadedKeys.push(key);

      const caption = captions[index];
      const date = takenAt[index];

      prepared.push({
        albumId: album.id,
        path: key,
        caption: caption ? String(caption).trim() || null : null,
        takenAt: date ? startOfDayUtc(date) : null,
        sortOrder,
      });

      sortOrder += 1;
    }

    return await prisma.$transaction(
      prepared.map((data) => prisma.photo.create({ data })),
    );
  } catch (error) {
    if (uploadedKeys.length) {
      await removeObjects(uploadedKeys).catch((cleanupError) => {
        console.error('[storage] Gagal membersihkan upload yang batal:', cleanupError.message);
      });
    }
    throw error;
  }
}

export async function getOwnedPhoto(albumId, photoId, userId) {
  const album = await getOwnedAlbum(albumId, userId);
  const photo = await prisma.photo.findUnique({ where: { id: photoId } });

  if (!photo || photo.albumId !== album.id) {
    throw new AppError(404, 'Foto tidak ditemukan pada album ini.');
  }

  return photo;
}

export async function deletePhoto(albumId, photoId, userId) {
  const photo = await getOwnedPhoto(albumId, photoId, userId);

  await prisma.photo.delete({ where: { id: photo.id } });

  try {
    await removeObjects([photo.path]);
  } catch (error) {
    console.error('[storage] Gagal menghapus file foto:', error.message);
  }

  return photo;
}

export async function getPhotosForDownload(albumId, photoIds, userId) {
  const album = await getOwnedAlbum(albumId, userId);

  const photos = await prisma.photo.findMany({
    where: { albumId: album.id, id: { in: photoIds } },
  });

  if (photos.length !== photoIds.length) {
    throw new AppError(404, 'Beberapa foto tidak ditemukan pada album ini.');
  }

  const byId = new Map(photos.map((photo) => [photo.id.toString(), photo]));
  return { album, photos: photoIds.map((id) => byId.get(id.toString())).filter(Boolean) };
}

export async function bulkDeletePhotos(albumId, photoIds, userId) {
  const album = await getOwnedAlbum(albumId, userId);

  const photos = await prisma.photo.findMany({
    where: { albumId: album.id, id: { in: photoIds } },
    select: { id: true, path: true },
  });

  if (photos.length !== photoIds.length) {
    throw new AppError(404, 'Beberapa foto tidak ditemukan pada album ini.');
  }

  await prisma.photo.deleteMany({
    where: { albumId: album.id, id: { in: photoIds } },
  });

  try {
    await removeObjects(photos.map((photo) => photo.path));
  } catch (error) {
    console.error('[storage] Gagal menghapus file foto:', error.message);
  }

  return photos.length;
}
