import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';
import { verifyToken } from '../services/authService.js';

function extractToken(req) {
  const cookieToken = req.cookies?.[env.cookieName];
  if (cookieToken) return cookieToken;

  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();

  return null;
}

export async function requireAuth(req, _res, next) {
  try {
    const token = extractToken(req);

    if (!token) {
      throw new AppError(401, 'Anda harus masuk terlebih dahulu.');
    }

    const payload = verifyToken(token);
    if (!payload?.sub || !/^\d+$/.test(String(payload.sub))) {
      throw new AppError(401, 'Token tidak valid.');
    }

    const user = await prisma.user.findUnique({ where: { id: BigInt(payload.sub) } });
    if (!user) {
      throw new AppError(401, 'Sesi tidak valid. Silakan masuk kembali.');
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}
