import 'dotenv/config';

function bool(value, fallback = false) {
  if (value === undefined || value === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(String(value).toLowerCase());
}

function int(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

if (isProduction && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET wajib diisi pada environment production.');
}

if (isProduction && process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET minimal 32 karakter pada environment production.');
}

export const env = {
  nodeEnv,
  isProduction,
  port: int(process.env.PORT, 4000),
  databaseUrl: process.env.DATABASE_URL,
  directUrl: process.env.DIRECT_URL || process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET || 'development-only-secret-change-me-506',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  jwtRememberExpiresIn: process.env.JWT_REMEMBER_EXPIRES_IN || '30d',
  cookieName: process.env.AUTH_COOKIE_NAME || '506_token',
  cookieSameSite: process.env.AUTH_COOKIE_SAMESITE || 'lax',
  cookieSecure: bool(process.env.AUTH_COOKIE_SECURE, isProduction),
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  storageDriver: (process.env.STORAGE_DRIVER || 'local').toLowerCase(),
  localStoragePath: process.env.LOCAL_STORAGE_PATH || './uploads',
  supabaseUrl: process.env.SUPABASE_URL,
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  supabaseBucket: process.env.SUPABASE_BUCKET || 'photos',
  maxFileSizeMb: int(process.env.MAX_FILE_SIZE_MB, 10),
  maxFilesPerUpload: int(process.env.MAX_FILES_PER_UPLOAD, 30),
  rateLimitDisabled: bool(process.env.RATE_LIMIT_DISABLED, false),
  publicAppUrl: process.env.PUBLIC_APP_URL || 'http://localhost:5173',
};

export const maxFileSizeBytes = env.maxFileSizeMb * 1024 * 1024;
