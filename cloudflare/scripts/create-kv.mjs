// Membuat KV namespace SITE lalu menulis id-nya ke wrangler.jsonc.
// Jalankan: npx wrangler login && npm run cf:create-kv
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const configFile = path.resolve(here, '../../wrangler.jsonc');
const config = fs.readFileSync(configFile, 'utf8');

const current = /"binding"\s*:\s*"SITE"[\s\S]*?"id"\s*:\s*"([^"]+)"/.exec(config)?.[1];
if (current && !current.startsWith('REPLACE_')) {
  console.log(`KV SITE sudah terpasang: ${current}`);
  process.exit(0);
}

const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const result = spawnSync(npx, ['wrangler', 'kv', 'namespace', 'create', 'SITE', '--json'], {
  encoding: 'utf8',
  shell: process.platform === 'win32',
});

if (result.status !== 0) {
  console.error(result.stdout || '');
  console.error(result.stderr || '');
  console.error('Gagal membuat KV. Jalankan `npx wrangler login` terlebih dahulu.');
  process.exit(1);
}

const start = result.stdout.indexOf('{');
const end = result.stdout.lastIndexOf('}');
const data = start >= 0 && end > start ? JSON.parse(result.stdout.slice(start, end + 1)) : null;
const id = data?.id;

if (!id) {
  console.error(result.stdout);
  console.error('ID KV tidak ditemukan pada output wrangler.');
  process.exit(1);
}

fs.writeFileSync(configFile, config.replace(current || 'REPLACE_WITH_KV_ID', id));
console.log(`KV SITE dibuat: ${id}`);
console.log('wrangler.jsonc sudah diperbarui.');
