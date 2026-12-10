import { prisma } from '../config/prisma.js';
import { serializeAlbum, serializePhoto } from '../utils/serializers.js';

export async function home(req, res) {
  const userId = req.user.id;

  const [albums, albumCount, photoCount, recentPhotos] = await Promise.all([
    prisma.album.findMany({
      where: { userId },
      include: {
        photos: { orderBy: [{ takenAt: 'asc' }, { id: 'asc' }], take: 1 },
        _count: { select: { photos: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 6,
    }),
    prisma.album.count({ where: { userId } }),
    prisma.photo.count({ where: { album: { userId } } }),
    prisma.photo.findMany({
      where: { album: { userId } },
      include: { album: { select: { id: true, title: true, memoryDate: true } } },
      orderBy: { createdAt: 'desc' },
      take: 8,
    }),
  ]);

  res.json({
    albums: albums.map(serializeAlbum),
    albumCount,
    photoCount,
    recentPhotos: recentPhotos.map(serializePhoto),
  });
}

export async function timeline(req, res) {
  const photos = await prisma.photo.findMany({
    where: { album: { userId: req.user.id } },
    include: { album: { select: { id: true, title: true, memoryDate: true } } },
    orderBy: [{ takenAt: { sort: 'desc', nulls: 'first' } }, { createdAt: 'desc' }],
  });

  const groups = new Map();

  for (const photo of photos) {
    const sourceDate = photo.takenAt || photo.createdAt;
    const year = sourceDate ? new Date(sourceDate).getUTCFullYear().toString() : 'Tanpa tahun';

    if (!groups.has(year)) groups.set(year, []);
    groups.get(year).push(serializePhoto(photo));
  }

  res.json({
    groups: [...groups.entries()].map(([year, items]) => ({ year, photos: items })),
    total: photos.length,
  });
}
