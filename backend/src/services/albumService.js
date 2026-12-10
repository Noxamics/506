import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { removeObjects } from './storageService.js';
import { startOfDayUtc } from '../utils/date.js';

const albumInclude = {
  photos: { orderBy: [{ takenAt: 'asc' }, { id: 'asc' }], take: 1 },
  _count: { select: { photos: true } },
};

export async function listAlbums(userId) {
  const [albums, featured] = await Promise.all([
    prisma.album.findMany({
      where: { userId },
      include: albumInclude,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.album.findFirst({
      where: { userId, isFeatured: true },
      include: albumInclude,
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  return { albums, featured };
}

export async function getOwnedAlbum(albumId, userId, includePhotos = false) {
  const album = await prisma.album.findUnique({
    where: { id: albumId },
    include: includePhotos
      ? {
          photos: { orderBy: [{ takenAt: 'asc' }, { id: 'asc' }] },
          _count: { select: { photos: true } },
        }
      : albumInclude,
  });

  if (!album) {
    throw new AppError(404, 'Album tidak ditemukan.');
  }

  if (album.userId !== userId) {
    throw new AppError(403, 'Anda tidak memiliki akses ke album ini.');
  }

  return album;
}

export async function createAlbum(userId, data) {
  return prisma.album.create({
    data: {
      userId,
      title: data.title,
      description: data.description,
      memoryDate: data.memoryDate ? startOfDayUtc(data.memoryDate) : null,
      isFeatured: data.isFeatured,
    },
    include: albumInclude,
  });
}

export async function updateAlbum(albumId, userId, data) {
  await getOwnedAlbum(albumId, userId);

  return prisma.album.update({
    where: { id: albumId },
    data: {
      title: data.title,
      description: data.description,
      memoryDate: data.memoryDate ? startOfDayUtc(data.memoryDate) : null,
      isFeatured: data.isFeatured,
    },
    include: albumInclude,
  });
}

export async function deleteAlbum(albumId, userId) {
  const album = await prisma.album.findUnique({
    where: { id: albumId },
    include: { photos: { select: { path: true } } },
  });

  if (!album) {
    throw new AppError(404, 'Album tidak ditemukan.');
  }

  if (album.userId !== userId) {
    throw new AppError(403, 'Anda tidak memiliki akses ke album ini.');
  }

  await prisma.album.delete({ where: { id: albumId } });

  try {
    await removeObjects(album.photos.map((photo) => photo.path));
  } catch (error) {
    console.error('[storage] Gagal menghapus file album:', error.message);
  }

  return album;
}
