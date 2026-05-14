import { prisma, uuidv7 } from '@dongy/db';
import { z } from 'zod';

import { errorResponse, json, parseBody, route } from '@/lib/api';
import { primarySupplierId, requireRole } from '@/lib/rbac';

const Input = z.object({ reason: z.string().min(5).max(500) });

export const POST = route(async (req) => {
  const user = await requireRole(['SUPPLIER', 'REVIEWER']);
  const id = new URL(req.url).pathname.split('/').slice(-2, -1)[0]!;
  const input = await parseBody(req, Input);

  const batch = await prisma.herbBatch.findUnique({
    where: { id },
    select: { id: true, supplierId: true, status: true },
  });
  if (!batch) return errorResponse('not_found', 'Batch not found', 404);

  const supplierId = primarySupplierId(user);
  const isReviewer = user.roles.some((r) => r.role === 'REVIEWER' || r.role === 'PLATFORM_ADMIN');
  if (!isReviewer && supplierId !== batch.supplierId) {
    return errorResponse('forbidden', 'Cannot recall batch outside your supplier', 403);
  }

  await prisma.$transaction([
    prisma.herbBatch.update({
      where: { id },
      data: { status: 'RECALLED', recallReason: input.reason },
    }),
    prisma.product.updateMany({
      where: { batchId: id, status: { not: 'ARCHIVED' } },
      data: { status: 'ARCHIVED' },
    }),
    prisma.custodyEvent.create({
      data: {
        id: uuidv7(),
        batchId: id,
        kind: 'RECALLED',
        occurredAt: new Date(),
        actorId: user.id,
        actorName: user.name ?? user.email,
        detail: { reason: input.reason },
        hash: 'recall-' + Date.now(), // proper hash chain computed by a worker
      },
    }),
  ]);

  return json({ ok: true });
});
