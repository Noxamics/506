import { beforeEach, describe, expect, it } from 'vitest';
import {
  app,
  createUser,
  loginAgent,
  prisma,
  request,
  resetDatabase,
} from './helpers.js';

describe('auth', () => {
  beforeEach(async () => {
    await resetDatabase();
    await createUser();
  });

  it('menolak login dengan password salah', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: 'test@example.com',
      password: 'salah',
    });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe('Email atau kata sandi tidak sesuai.');
  });

  it('login berhasil dan cookie httpOnly terpasang', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: 'test@example.com',
      password: 'secret123',
    });

    expect(response.status).toBe(200);
    expect(response.body.user.email).toBe('test@example.com');
    expect(response.body.user.password).toBeUndefined();

    const cookie = response.headers['set-cookie']?.join(';');
    expect(cookie).toContain('506_token=');
    expect(cookie).toContain('HttpOnly');
  });

  it('mengembalikan user untuk sesi yang valid', async () => {
    const { agent } = await loginAgent();
    const response = await agent.get('/api/auth/me');

    expect(response.status).toBe(200);
    expect(response.body.user.email).toBe('test@example.com');
  });

  it('logout menghapus sesi', async () => {
    const { agent } = await loginAgent();

    const logout = await agent.post('/api/auth/logout');
    expect(logout.status).toBe(200);

    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(401);
  });

  it('menerima hash password Laravel ($2y$)', async () => {
    const bcrypt = (await import('bcryptjs')).default;
    const laravelHash = await bcrypt.hash('secret123', 10);
    await prisma.user.update({
      where: { email: 'test@example.com' },
      data: { password: laravelHash.replace(/^\$2[aby]\$/, '$2y$') },
    });

    const { response } = await loginAgent();
    expect(response.status).toBe(200);
  });
});
