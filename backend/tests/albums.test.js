import { beforeEach, describe, expect, it } from 'vitest';
import {
  createUser,
  loginAgent,
  prisma,
  resetDatabase,
} from './helpers.js';

describe('albums', () => {
  let agent;

  beforeEach(async () => {
    await resetDatabase();
    await createUser();
    ({ agent } = await loginAgent());
  });

  it('membuat album dan menampilkannya di list', async () => {
    const created = await agent.post('/api/albums').send({
      title: 'Sehari di tepi laut',
      description: 'Cerita singkat',
      memoryDate: '2026-05-06',
      isFeatured: true,
    });

    expect(created.status).toBe(201);
    expect(created.body.album.title).toBe('Sehari di tepi laut');
    expect(created.body.album.memoryDate).toBe('2026-05-06');
    expect(created.body.album.isFeatured).toBe(true);

    const list = await agent.get('/api/albums');
    expect(list.status).toBe(200);
    expect(list.body.albums).toHaveLength(1);
    expect(list.body.featured.id).toBe(created.body.album.id);
  });

  it('menolak judul kosong', async () => {
    const response = await agent.post('/api/albums').send({ title: '   ' });

    expect(response.status).toBe(422);
    expect(response.body.message).toBe('Beri album ini sebuah judul.');
  });

  it('memperbarui album', async () => {
    const created = await agent.post('/api/albums').send({ title: 'Awal' });
    const id = created.body.album.id;

    const updated = await agent.put(`/api/albums/${id}`).send({
      title: 'Judul baru',
      description: 'Diperbarui',
      isFeatured: false,
    });

    expect(updated.status).toBe(200);
    expect(updated.body.album.title).toBe('Judul baru');

    const detail = await agent.get(`/api/albums/${id}`);
    expect(detail.body.album.description).toBe('Diperbarui');
  });

  it('menghapus album', async () => {
    const created = await agent.post('/api/albums').send({ title: 'Akan dihapus' });
    const id = created.body.album.id;

    const deleted = await agent.delete(`/api/albums/${id}`);
    expect(deleted.status).toBe(200);

    const detail = await agent.get(`/api/albums/${id}`);
    expect(detail.status).toBe(404);
  });

  it('menolak akses album milik user lain', async () => {
    const created = await agent.post('/api/albums').send({ title: 'Privat' });
    const id = created.body.album.id;

    await createUser({ name: 'User Lain', email: 'lain@example.com' });
    const { agent: otherAgent } = await loginAgent('lain@example.com');

    const show = await otherAgent.get(`/api/albums/${id}`);
    expect(show.status).toBe(403);

    const update = await otherAgent.put(`/api/albums/${id}`).send({ title: 'Hack' });
    expect(update.status).toBe(403);

    const remove = await otherAgent.delete(`/api/albums/${id}`);
    expect(remove.status).toBe(403);
  });

  it('beranda mengembalikan statistik dan timeline', async () => {
    await agent.post('/api/albums').send({
      title: 'Satu',
      memoryDate: '2025-05-05',
    });

    const home = await agent.get('/api/home');
    expect(home.status).toBe(200);
    expect(home.body.albumCount).toBe(1);
    expect(home.body.photoCount).toBe(0);
    expect(home.body.albums).toHaveLength(1);

    const timeline = await agent.get('/api/timeline');
    expect(timeline.status).toBe(200);
    expect(timeline.body.groups).toEqual([]);
  });
});
