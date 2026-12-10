import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const base = {
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.rateLimitDisabled,
  validate: false,
  message: { message: 'Terlalu banyak permintaan. Coba lagi beberapa saat lagi.' },
};

export const authLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: { message: 'Terlalu banyak percobaan masuk. Coba lagi dalam 15 menit.' },
});

export const apiLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  limit: 600,
});
