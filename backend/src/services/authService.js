import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/AppError.js';

const DUMMY_HASH = '$2a$12$C6UzMDM.H6dfI/f/IKcEe.6iFq7C8c5v5v5v5v5v5v5v5v5v5v5v';

export async function authenticate(email, password) {
  const user = await prisma.user.findUnique({ where: { email } });
  const hash = user?.password || DUMMY_HASH;
  const valid = await bcrypt.compare(password, hash);

  if (!user || !valid) {
    throw new AppError(401, 'Email atau kata sandi tidak sesuai.');
  }

  return user;
}

export function signToken(user, remember = false) {
  return jwt.sign({}, env.jwtSecret, {
    subject: user.id.toString(),
    expiresIn: remember ? env.jwtRememberExpiresIn : env.jwtExpiresIn,
  });
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, env.jwtSecret);
  } catch {
    throw new AppError(401, 'Sesi Anda telah berakhir. Silakan masuk kembali.');
  }
}

export function cookieOptions(remember = false) {
  const options = {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSameSite,
    path: '/',
  };

  if (remember) {
    options.maxAge = 30 * 24 * 60 * 60 * 1000;
  } else {
    options.maxAge = 12 * 60 * 60 * 1000;
  }

  return options;
}

export function clearCookieOptions() {
  return {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSameSite,
    path: '/',
  };
}
