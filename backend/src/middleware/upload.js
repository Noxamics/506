import multer from 'multer';
import { env, maxFileSizeBytes } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { toArray } from './validate.js';

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/jpg']);

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: maxFileSizeBytes,
    files: env.maxFilesPerUpload,
    fields: 100,
  },
  fileFilter: (_req, file, callback) => {
    if (!ALLOWED_MIME.has(String(file.mimetype).toLowerCase())) {
      return callback(new AppError(422, 'Gunakan format JPG, PNG, atau WEBP.'));
    }
    return callback(null, true);
  },
});

export const uploadPhotos = upload.fields([
  { name: 'photos', maxCount: env.maxFilesPerUpload },
  { name: 'captions', maxCount: env.maxFilesPerUpload },
  { name: 'takenAt', maxCount: env.maxFilesPerUpload },
]);

export const normalizeUploadFields = (req, _res, next) => {
  req.body = req.body || {};
  req.body.captions = toArray(req.body.captions);
  req.body.takenAt = toArray(req.body.takenAt);
  next();
};
