import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  albumBodySchema,
  bulkDeleteSchema,
  downloadSchema,
  paramsAlbumSchema,
  paramsPhotoSchema,
} from '../validators/schemas.js';
import {
  destroy as destroyAlbum,
  index,
  show,
  store,
  update,
} from '../controllers/albumController.js';
import {
  bulkDestroy,
  destroy as destroyPhoto,
  download,
  show as showPhoto,
  store as storePhoto,
} from '../controllers/photoController.js';
import { normalizeUploadFields, uploadPhotos } from '../middleware/upload.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const albumRouter = Router();

albumRouter.use(requireAuth);

albumRouter.get('/', asyncHandler(index));
albumRouter.post('/', validate(albumBodySchema), asyncHandler(store));

albumRouter.get(
  '/:albumId/photos/:photoId/image',
  validate(paramsPhotoSchema, 'params'),
  asyncHandler(showPhoto),
);

albumRouter.post(
  '/:albumId/photos/download',
  validate(paramsAlbumSchema, 'params'),
  validate(downloadSchema),
  asyncHandler(download),
);

albumRouter.post(
  '/:albumId/photos',
  validate(paramsAlbumSchema, 'params'),
  uploadPhotos,
  normalizeUploadFields,
  asyncHandler(storePhoto),
);

albumRouter.delete(
  '/:albumId/photos/bulk',
  validate(paramsAlbumSchema, 'params'),
  validate(bulkDeleteSchema),
  asyncHandler(bulkDestroy),
);

albumRouter.delete(
  '/:albumId/photos/:photoId',
  validate(paramsPhotoSchema, 'params'),
  asyncHandler(destroyPhoto),
);

albumRouter.get(
  '/:albumId',
  validate(paramsAlbumSchema, 'params'),
  asyncHandler(show),
);

albumRouter.put(
  '/:albumId',
  validate(paramsAlbumSchema, 'params'),
  validate(albumBodySchema),
  asyncHandler(update),
);

albumRouter.delete(
  '/:albumId',
  validate(paramsAlbumSchema, 'params'),
  asyncHandler(destroyAlbum),
);
