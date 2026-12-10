import { toDateOnly, toIso, toNumber } from './date.js';

export function imagePath(albumId, photoId) {
  return `/api/albums/${toNumber(albumId)}/photos/${toNumber(photoId)}/image`;
}

export function serializeUser(user) {
  return {
    id: toNumber(user.id),
    name: user.name,
    email: user.email,
    emailVerifiedAt: toIso(user.emailVerifiedAt),
    createdAt: toIso(user.createdAt),
    updatedAt: toIso(user.updatedAt),
  };
}

export function serializePhoto(photo) {
  return {
    id: toNumber(photo.id),
    albumId: toNumber(photo.albumId),
    caption: photo.caption ?? null,
    takenAt: toDateOnly(photo.takenAt),
    sortOrder: photo.sortOrder ?? 0,
    createdAt: toIso(photo.createdAt),
    updatedAt: toIso(photo.updatedAt),
    imagePath: imagePath(photo.albumId, photo.id),
    ...(photo.album
      ? {
          album: {
            id: toNumber(photo.album.id),
            title: photo.album.title,
            memoryDate: toDateOnly(photo.album.memoryDate),
          },
        }
      : {}),
  };
}

export function serializeAlbum(album) {
  const cover = album.photos?.[0] ?? null;
  const photosCount = album._count?.photos ?? album.photosCount ?? album.photos?.length ?? 0;

  return {
    id: toNumber(album.id),
    title: album.title,
    description: album.description ?? null,
    memoryDate: toDateOnly(album.memoryDate),
    isFeatured: Boolean(album.isFeatured),
    photosCount,
    coverPhotoId: cover ? toNumber(cover.id) : null,
    coverImagePath: cover ? imagePath(album.id, cover.id) : null,
    createdAt: toIso(album.createdAt),
    updatedAt: toIso(album.updatedAt),
  };
}

export function serializeAlbumDetail(album) {
  return {
    ...serializeAlbum(album),
    photos: (album.photos ?? []).map(serializePhoto),
  };
}
