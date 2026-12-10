// Auth Worker 506: PBKDF2 (default, cukup untuk Workers Free) + opsi bcrypt.
import bcrypt from 'bcryptjs';
import { HttpError } from './http.js';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export const DEFAULT_COOKIE = '506_token';
export const SESSION_HOURS = 12;
export const REMEMBER_DAYS = 30;

function bytesToBase64(bytes) {
  let binary = '';
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let index = 0; index < view.length; index += 1) {
    binary += String.fromCharCode(view[index]);
  }
  return btoa(binary);
}

function base64ToBytes(value) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function base64Url(bytes) {
  return bytesToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(value) {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/');
  return base64ToBytes(padded + '='.repeat((4 - (padded.length % 4)) % 4));
}

function sameString(a, b) {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let index = 0; index < a.length; index += 1) {
    result |= a.charCodeAt(index) ^ b.charCodeAt(index);
  }
  return result === 0;
}

export async function derivePasswordHash(password, salt, iterations) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(String(password)),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: base64ToBytes(salt),
      iterations: Number(iterations) || 1000,
      hash: 'SHA-256',
    },
    key,
    256,
  );
  return bytesToBase64(bits);
}

export async function verifyPassword(user, password, env) {
  if (env.AUTH_STRICT === 'true' && user.passwordBcrypt) {
    return bcrypt.compare(String(password), user.passwordBcrypt);
  }

  const record = user.password;
  if (!record || record.scheme !== 'pbkdf2-sha256') return false;

  const candidate = await derivePasswordHash(password, record.salt, record.iterations);
  return sameString(candidate, record.hash);
}

async function hmac(secret, value) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(String(secret)),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return base64Url(new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(value))));
}

function requireSecret(env) {
  if (!env.AUTH_SECRET || String(env.AUTH_SECRET).length < 32) {
    throw new HttpError(500, 'AUTH_SECRET belum diatur (minimal 32 karakter).');
  }
  return env.AUTH_SECRET;
}

export async function signSession(userId, maxAgeSeconds, env) {
  const payload = base64Url(
    encoder.encode(JSON.stringify({ sub: Number(userId), exp: Date.now() + maxAgeSeconds * 1000 })),
  );
  const signature = await hmac(requireSecret(env), payload);
  return `${payload}.${signature}`;
}

export async function verifySession(token, env) {
  if (!token || !token.includes('.')) {
    throw new HttpError(401, 'Sesi Anda telah berakhir. Silakan masuk kembali.');
  }

  const [payload, signature] = token.split('.');
  if (!payload || !signature) {
    throw new HttpError(401, 'Sesi Anda telah berakhir. Silakan masuk kembali.');
  }

  const expected = await hmac(requireSecret(env), payload);
  if (!sameString(expected, signature)) {
    throw new HttpError(401, 'Sesi Anda telah berakhir. Silakan masuk kembali.');
  }

  let data;
  try {
    data = JSON.parse(decoder.decode(base64UrlToBytes(payload)));
  } catch {
    throw new HttpError(401, 'Sesi Anda telah berakhir. Silakan masuk kembali.');
  }

  if (!data || !/^\d+$/.test(String(data.sub)) || Number(data.exp) < Date.now()) {
    throw new HttpError(401, 'Sesi Anda telah berakhir. Silakan masuk kembali.');
  }

  return data;
}

export function cookieName(env) {
  return env.AUTH_COOKIE_NAME || DEFAULT_COOKIE;
}

export function cookieOptions(env) {
  const secure =
    env.AUTH_COOKIE_SECURE === undefined
      ? true
      : String(env.AUTH_COOKIE_SECURE).toLowerCase() === 'true';
  const sameSite = env.AUTH_COOKIE_SAMESITE || 'Lax';

  return {
    httpOnly: true,
    secure,
    sameSite,
    path: '/',
  };
}

export function sessionCookie(token, maxAgeSeconds, env) {
  const options = cookieOptions(env);
  const parts = [
    `${cookieName(env)}=${token}`,
    'HttpOnly',
    `SameSite=${options.sameSite}`,
    `Path=${options.path}`,
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (options.secure) parts.push('Secure');
  return parts.join('; ');
}

export function clearSessionCookie(env) {
  const options = cookieOptions(env);
  const parts = [
    `${cookieName(env)}=`,
    'HttpOnly',
    `SameSite=${options.sameSite}`,
    `Path=${options.path}`,
    'Max-Age=0',
  ];
  if (options.secure) parts.push('Secure');
  return parts.join('; ');
}

export function readCookie(request, env) {
  const name = cookieName(env);
  const cookie = request.headers.get('cookie') || '';
  const match = new RegExp(`(?:^|; )${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}=([^;]+)`).exec(cookie);
  return match ? decodeURIComponent(match[1]) : null;
}

export function readToken(request, env) {
  const cookie = readCookie(request, env);
  if (cookie) return cookie;

  const header = request.headers.get('authorization') || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return null;
}

export async function requireUser(request, env, state) {
  const token = readToken(request, env);
  if (!token) {
    throw new HttpError(401, 'Anda harus masuk terlebih dahulu.');
  }

  const payload = await verifySession(token, env);
  const id = Number(payload.sub);
  const user = (state.users || []).find((item) => Number(item.id) === id);
  if (!user) {
    throw new HttpError(401, 'Sesi tidak valid. Silakan masuk kembali.');
  }

  return user;
}
