import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});

export async function connectPrisma() {
  try {
    await prisma.$connect();
    console.log('[Prisma] Database connected successfully.');
  } catch (error) {
    console.error('[Prisma] Database connection error:', error.message);
    throw error;
  }
}
