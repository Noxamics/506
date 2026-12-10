import fs from 'node:fs/promises';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

let supabaseClient = null;

function getSupabase() {
  if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
    throw new Error(
      'SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib diisi ketika STORAGE_DRIVER=supabase.',
    );
  }

  if (!supabaseClient) {
    supabaseClient = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  return supabaseClient;
}

function resolveLocalPath(key) {
  const root = path.resolve(env.localStoragePath);
  const target = path.resolve(root, key);
  const prefix = root.endsWith(path.sep) ? root : `${root}${path.sep}`;

  if (target !== root && !target.startsWith(prefix)) {
    throw new AppError(400, 'Path penyimpanan tidak valid.');
  }

  return target;
}

export async function putObject(key, buffer, contentType, overwrite = false) {
  if (env.storageDriver === 'supabase') {
    const { error } = await getSupabase()
      .storage.from(env.supabaseBucket)
      .upload(key, buffer, { contentType, upsert: overwrite });

    if (error) {
      throw new AppError(502, `Gagal mengunggah file ke storage: ${error.message}`);
    }

    return;
  }

  const target = resolveLocalPath(key);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, buffer);
}

export async function getObject(key) {
  if (env.storageDriver === 'supabase') {
    const { data, error } = await getSupabase().storage.from(env.supabaseBucket).download(key);

    if (error || !data) {
      throw new AppError(404, 'File foto tidak ditemukan di storage.');
    }

    return Buffer.from(await data.arrayBuffer());
  }

  try {
    return await fs.readFile(resolveLocalPath(key));
  } catch (error) {
    if (error?.code === 'ENOENT') {
      throw new AppError(404, 'File foto tidak ditemukan di storage.');
    }
    throw error;
  }
}

export async function objectExists(key) {
  if (env.storageDriver === 'supabase') {
    const parts = key.split('/');
    const filename = parts.pop();
    const folder = parts.join('/');
    const { data, error } = await getSupabase()
      .storage.from(env.supabaseBucket)
      .list(folder, { search: filename, limit: 1 });

    if (error) return false;
    return (data || []).some((item) => item.name === filename);
  }

  try {
    await fs.access(resolveLocalPath(key));
    return true;
  } catch {
    return false;
  }
}

export async function removeObjects(keys) {
  const uniqueKeys = [...new Set((keys || []).filter(Boolean))];
  if (!uniqueKeys.length) return;

  if (env.storageDriver === 'supabase') {
    const { error } = await getSupabase().storage.from(env.supabaseBucket).remove(uniqueKeys);
    if (error) {
      throw new AppError(502, `Gagal menghapus file dari storage: ${error.message}`);
    }
    return;
  }

  await Promise.all(
    uniqueKeys.map(async (key) => {
      try {
        await fs.unlink(resolveLocalPath(key));
      } catch (error) {
        if (error?.code !== 'ENOENT') throw error;
      }
    }),
  );
}
