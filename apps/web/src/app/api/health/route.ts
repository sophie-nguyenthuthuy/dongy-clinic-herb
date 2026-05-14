import { prisma } from '@dongy/db/client';

import { json, route } from '@/lib/api';

export const GET = route(
  async () => {
    let dbOk = false;
    try {
      await prisma.$queryRaw`SELECT 1`;
      dbOk = true;
    } catch {
      dbOk = false;
    }
    return json(
      {
        status: dbOk ? 'ok' : 'degraded',
        checks: { db: dbOk ? 'ok' : 'fail' },
        ts: new Date().toISOString(),
      },
      { status: dbOk ? 200 : 503 },
    );
  },
  { scope: 'public' },
);
