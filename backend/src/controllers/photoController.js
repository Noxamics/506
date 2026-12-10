import mime from 'mime-types';
import { asyncHandler } from '../utils/asyncHandler.js';
import { serializePhoto } from '../utils/serializers.js';
import { getObject } from '../services/storageService.js';
import {
  bulkDeletePhotos,
  createPhotos,
  deletePhoto,
  getOwnedPhoto,
  getPhotosForDownload,
} from '../services/photoService.js';
import { buildZip, singleDownloadName } from '../services/zipService.js';

export const store = asyncHandler(async (req, res) => {
  const photos = await createPhotos({
    albumId: req.params.albumId,
    userId: req.user.id,
    files: req.files?.photos || [],
    captions: req.body.captions,
    takenAt: req.body.takenAt,
  });

  res.status(201).json({
    message: 'Foto berhasil ditambahkan ke album.',
    photos: photos.map(serializePhoto),
  });
});

export const show = asyncHandler(async (req, res) => {
  const photo = await getOwnedPhoto(req.params.albumId, req.params.photoId, req.user.id);
  const buffer = await getObject(photo.path);
  const contentType = mime.lookup(photo.path) || 'application/octet-stream';

  res.set('Content-Type', contentType);
  res.set('Content-Length', String(buffer.length));
  res.set('Cache-Control', 'private, max-age=86400');
  res.send(buffer);
});

export const download = asyncHandler(async (req, res, next) => {
  const { album, photos } = await getPhotosForDownload(
    req.params.albumId,
    req.body.photoIds,
    req.user.id,
  );

  if (photos.length === 1) {
    const photo = photos[0];
    const buffer = await getObject(photo.path);
    const filename = singleDownloadName(photo);

    res.set('Content-Type', mime.lookup(photo.path) || 'application/octet-stream');
    res.set('Content-Length', String(buffer.length));
    res.set('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
    return;
  }

  await buildZip(res, album, photos, next);
});

export const destroy = asyncHandler(async (req, res) => {
  await deletePhoto(req.params.albumId, req.params.photoId, req.user.id);
  res.json({ message: 'Foto berhasil dihapus.' });
});

export const bulkDestroy = asyncHandler(async (req, res) => {
  const count = await bulkDeletePhotos(
    req.params.albumId,
    req.body.photoIds,
    req.user.id,
  );

  res.json({ message: `${count} foto berhasil dihapus.`, count });
});
