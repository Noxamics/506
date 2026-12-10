import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  createUser,
  loginAgent,
  prisma,
  resetDatabase,
} from './helpers.js';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

const uploadRoot = path.resolve(process.env.LOCAL_STORAGE_PATH || './tests/.uploads');

function localFile(photo) {
  return path.join(uploadRoot, photo.path);
}

describe('photos', () => {
  let agent;
  let albumId;

  beforeEach(async () => {
    fs.rmSync(uploadRoot, { recursive: true, force: true });
    await resetDatabase();
    await createUser();
    ({ agent } = await loginAgent());

    const album = await agent.post('/api/albums').send({ title: 'Album Foto' });
    albumId = album.body.album.id;
  });

  async function uploadPhoto(name = 'foto.png') {
    return agent
      .post(`/api/albums/${albumId}/photos`)
      .attach('photos', PNG, { filename: name, contentType: 'image/png' });
  }

  it('mengunggah foto dan menyimpan file', async () => {
    const response = await uploadPhoto();
    expect(response.status).toBe(201);
    expect(response.body.photos).toHaveLength(1);

    const photo = await prisma.photo.findFirst({ where: { albumId: BigInt(albumId) } });
    expect(photo).not.toBeNull();
    expect(fs.existsSync(localFile(photo))).toBe(true);
  });

  it('menyajikan gambar melalui endpoint privat', async () => {
    const uploaded = await uploadPhoto();
    const photoId = uploaded.body.photos[0].id;

    const image = await agent.get(`/api/albums/${albumId}/photos/${photoId}/image`);
    expect(image.status).toBe(200);
    expect(image.headers['content-type']).toContain('image/png');
    expect(image.body.length).toBeGreaterThan(0);
  });

  it('mengunduh satu foto', async () => {
    const uploaded = await uploadPhoto();
    const photoId = uploaded.body.photos[0].id;

    const download = await agent
      .post(`/api/albums/${albumId}/photos/download`)
      .send({ photoIds: [photoId] });

    expect(download.status).toBe(200);
    expect(download.headers['content-disposition']).toContain('.png');
    expect(download.body.length).toBeGreaterThan(0);
  });

  it('mengunduh beberapa foto sebagai ZIP', async () => {
    const first = await uploadPhoto('satu.png');
    const second = await uploadPhoto('dua.png');

    const zip = await agent
      .post(`/api/albums/${albumId}/photos/download`)
      .send({
        photoIds: [first.body.photos[0].id, second.body.photos[0].id],
      })
      .buffer(true)
      .parse((res, callback) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => callback(null, Buffer.concat(chunks)));
      });

    expect(zip.status).toBe(200);
    expect(zip.headers['content-type']).toContain('application/zip');
    expect(zip.body.subarray(0, 2).toString()).toBe('PK');
  });

  it('menghapus foto dan file storage', async () => {
    const uploaded = await uploadPhoto();
    const photoId = uploaded.body.photos[0].id;
    const photo = await prisma.photo.findUnique({ where: { id: BigInt(photoId) } });

    const deleted = await agent.delete(`/api/albums/${albumId}/photos/${photoId}`);
    expect(deleted.status).toBe(200);
    expect(fs.existsSync(localFile(photo))).toBe(false);

    const remaining = await prisma.photo.count();
    expect(remaining).toBe(0);
  });

  it('menghapus banyak foto sekaligus', async () => {
    const first = await uploadPhoto('a.png');
    const second = await uploadPhoto('b.png');
    const ids = [first.body.photos[0].id, second.body.photos[0].id];

    const deleted = await agent
      .delete(`/api/albums/${albumId}/photos/bulk`)
      .send({ photoIds: ids });

    expect(deleted.status).toBe(200);
    expect(deleted.body.count).toBe(2);
    expect(await prisma.photo.count()).toBe(0);
  });

  it('menolak file non-gambar', async () => {
    const response = await agent
      .post(`/api/albums/${albumId}/photos`)
      .attach('photos', Buffer.from('bukan gambar'), {
        filename: 'catatan.txt',
        contentType: 'text/plain',
      });

    expect(response.status).toBe(422);
    expect(response.body.message).toBe('Gunakan format JPG, PNG, atau WEBP.');
  });

  it('menolak akses foto milik user lain', async () => {
    const uploaded = await uploadPhoto();
    const photoId = uploaded.body.photos[0].id;

    await createUser({ name: 'User Lain', email: 'lain@example.com' });
    const { agent: otherAgent } = await loginAgent('lain@example.com');

    const image = await otherAgent.get(`/api/albums/${albumId}/photos/${photoId}/image`);
    expect(image.status).toBe(403);

    const remove = await otherAgent.delete(`/api/albums/${albumId}/photos/${photoId}`);
    expect(remove.status).toBe(403);
  });

  it('menghapus file saat album dihapus', async () => {
    const uploaded = await uploadPhoto();
    const photo = await prisma.photo.findUnique({
      where: { id: BigInt(uploaded.body.photos[0].id) },
    });

    const deleted = await agent.delete(`/api/albums/${albumId}`);
    expect(deleted.status).toBe(200);
    expect(await prisma.photo.count()).toBe(0);
    expect(fs.existsSync(localFile(photo))).toBe(false);
  });
});
