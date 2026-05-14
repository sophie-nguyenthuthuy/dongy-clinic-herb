import { PrismaClient } from './generated/client';

declare global {

  var __dongyPrisma: PrismaClient | undefined;
}

const logLevels =
  process.env.NODE_ENV === 'production'
    ? (['error', 'warn'] as const)
    : (['error', 'warn'] as const);

export const prisma: PrismaClient =
  globalThis.__dongyPrisma ??
  new PrismaClient({
    log: [...logLevels],
  });

if (process.env.NODE_ENV !== 'production') {
  globalThis.__dongyPrisma = prisma;
}

export type { Prisma } from './generated/client';
export * from './generated/client';
