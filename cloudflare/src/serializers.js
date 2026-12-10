// Serializer yang meniru bentuk JSON backend Express 506.

export function toNumber(value) {
  if (value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export function toDateOnly(value) {
  if (!value) return null;
  const text = String(value);
  const dateOnly = text.match(/^(\d{4}-\d{2}-\d{2})/);
  if (dateOnly) return dateOnly[1];

  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
}

export function toIso(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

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

function withAlbum(photo) {
  return photo.album
    ? {
        album: {
          id: toNumber(photo.album.id),
          title: photo.album.title,
          memoryDate: toDateOnly(photo.album.memoryDate),
        },
      }
    : {};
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
    ...withAlbum(photo),
  };
}

export function photosForAlbum(albumId, photos) {
  return photos
    .filter((photo) => Number(photo.albumId) === Number(albumId))
    .sort((a, b) => {
      if (a.takenAt === b.takenAt) return Number(a.id) - Number(b.id);
      if (!a.takenAt) return 1;
      if (!b.takenAt) return -1;
      return String(a.takenAt).localeCompare(String(b.takenAt)) || Number(a.id) - Number(b.id);
    });
}

export function serializeAlbum(album, albumPhotos = []) {
  const ordered = photosForAlbum(album.id, albumPhotos);
  const cover = ordered[0] ?? null;

  return {
    id: toNumber(album.id),
    title: album.title,
    description: album.description ?? null,
    memoryDate: toDateOnly(album.memoryDate),
    isFeatured: Boolean(album.isFeatured),
    photosCount: ordered.length,
    coverPhotoId: cover ? toNumber(cover.id) : null,
    coverImagePath: cover ? imagePath(album.id, cover.id) : null,
    createdAt: toIso(album.createdAt),
    updatedAt: toIso(album.updatedAt),
  };
}

export function serializeAlbumDetail(album, albumPhotos = []) {
  const ordered = photosForAlbum(album.id, albumPhotos);

  return {
    ...serializeAlbum(album, ordered),
    photos: ordered.map((photo) => serializePhoto(photo)),
  };
}
