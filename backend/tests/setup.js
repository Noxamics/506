import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve('.env.test'), override: true });

process.env.NODE_ENV = process.env.NODE_ENV || 'test';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;
process.env.DIRECT_URL = process.env.DATABASE_URL;
process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'test-secret-506-minimal-32-characters-long';
process.env.RATE_LIMIT_DISABLED = 'true';
process.env.STORAGE_DRIVER = 'local';
process.env.LOCAL_STORAGE_PATH = process.env.LOCAL_STORAGE_PATH || './tests/.uploads';

const uploadRoot = path.resolve(process.env.LOCAL_STORAGE_PATH);
if (fs.existsSync(uploadRoot)) {
  fs.rmSync(uploadRoot, { recursive: true, force: true });
}
