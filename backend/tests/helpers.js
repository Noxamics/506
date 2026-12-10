import bcrypt from 'bcryptjs';
import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

export { app, prisma, request };

export async function resetDatabase() {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE photos, albums, users RESTART IDENTITY CASCADE',
  );
}

export async function createUser({
  name = 'Test User',
  email = 'test@example.com',
  password = 'secret123',
} = {}) {
  return prisma.user.create({
    data: {
      name,
      email,
      password: await bcrypt.hash(password, 10),
    },
  });
}

export async function loginAgent(email = 'test@example.com', password = 'secret123') {
  const agent = request.agent(app);
  const response = await agent.post('/api/auth/login').send({ email, password });
  return { agent, response };
}
