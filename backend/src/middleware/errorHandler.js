import multer from 'multer';
import { AppError } from '../utils/AppError.js';

export function notFound(req, _res, next) {
  next(new AppError(404, `Endpoint tidak ditemukan: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(error, _req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof AppError) {
    return res.status(error.statusCode).json({
      message: error.message,
      ...(error.errors ? { errors: error.errors } : {}),
    });
  }

  if (error instanceof multer.MulterError) {
    const messages = {
      LIMIT_FILE_SIZE: 'Setiap foto maksimal 10 MB.',
      LIMIT_FILE_COUNT: 'Maksimal 30 foto sekali unggah.',
      LIMIT_UNEXPECTED_FILE: 'Jumlah atau nama field upload tidak valid.',
      LIMIT_FIELD_COUNT: 'Terlalu banyak field pada form upload.',
    };

    return res.status(error.code === 'LIMIT_FILE_SIZE' ? 413 : 422).json({
      message: messages[error.code] || 'Upload foto gagal.',
    });
  }

  if (error.name === 'ZodError') {
    return res.status(422).json({
      message: error.issues?.[0]?.message || 'Data yang dikirim tidak valid.',
      errors: error.issues,
    });
  }

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Body JSON tidak valid.' });
  }

  if (error.code === 'P2025') {
    return res.status(404).json({ message: 'Data tidak ditemukan.' });
  }

  if (error.code === 'P2002') {
    return res.status(409).json({ message: 'Data tersebut sudah ada.' });
  }

  if (error.code === 'P2003') {
    return res.status(409).json({ message: 'Data masih berelasi dengan data lain.' });
  }

  console.error('[server] Unhandled error:', error);

  return res.status(500).json({
    message:
      process.env.NODE_ENV === 'production'
        ? 'Terjadi kesalahan pada server.'
        : error.message || 'Terjadi kesalahan pada server.',
  });
}
