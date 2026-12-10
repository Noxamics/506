import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { serializeUser } from '../utils/serializers.js';
import {
  authenticate,
  clearCookieOptions,
  cookieOptions,
  signToken,
} from '../services/authService.js';

export async function login(req, res) {
  const { email, password, remember } = req.body;
  const user = await authenticate(email, password);
  const token = signToken(user, remember);

  res.cookie(env.cookieName, token, cookieOptions(remember));

  res.json({
    message: 'Selamat datang kembali.',
    user: serializeUser(user),
  });
}

export async function logout(_req, res) {
  res.clearCookie(env.cookieName, clearCookieOptions());
  res.json({ message: 'Anda telah keluar.' });
}

export async function me(req, res) {
  if (!req.user) {
    throw new AppError(401, 'Anda harus masuk terlebih dahulu.');
  }

  res.json({ user: serializeUser(req.user) });
}
