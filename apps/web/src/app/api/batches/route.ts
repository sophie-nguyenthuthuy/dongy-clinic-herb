import { prisma, uuidv7 } from '@dongy/db';
import { BatchCreateInput } from '@dongy/types';

import { json, parseBody, route } from '@/lib/api';
import { primarySupplierId, requireRole } from '@/lib/rbac';

export const POST = route(async (req) => {
  const user = await requireRole(['SUPPLIER']);
  const supplierId = primarySupplierId(user);
  if (!supplierId) {
    return json(
      { error: { code: 'no_supplier', message: 'User has no supplier' } },
      { status: 400 },
    );
  }

  const input = await parseBody(req, BatchCreateInput);

  // Generate a short, human-friendly batch code. Format: VN-{province?}-{yy}-{nnnn}
  const yy = new Date().getFullYear().toString().slice(-2);
  const sequence = (await prisma.herbBatch.count({ where: { supplierId } })) + 1;
  const code = `VN-${yy}-${sequence.toString().padStart(4, '0')}`;
  const id = uuidv7();
  const qrId = `qr_${code.toLowerCase().replace(/-/g, '_')}_${id.slice(0, 8)}`;

  const batch = await prisma.herbBatch.create({
    data: {
      id,
      code,
      qrId,
      supplierId,
      speciesId: input.speciesId,
      ...(input.farmId ? { farmId: input.farmId } : {}),
      harvestedAt: input.harvestedAt,
      ...(input.processedAt ? { processedAt: input.processedAt } : {}),
      ...(input.processingMethod ? { processingMethod: input.processingMethod } : {}),
      quantityKg: input.quantityKg,
      ...(input.unitPriceVnd !== undefined ? { unitPriceVnd: input.unitPriceVnd } : {}),
      status: 'DRAFT',
    },
    select: { id: true, code: true, qrId: true, status: true },
  });

  return json({ batch }, { status: 201 });
});

export const GET = route(async (req) => {
  const user = await requireRole(['SUPPLIER', 'REVIEWER']);
  const url = new URL(req.url);
  const status = url.searchParams.get('status');

  const supplierId = primarySupplierId(user);

  const batches = await prisma.herbBatch.findMany({
    where: {
      ...(supplierId ? { supplierId } : {}),
      ...(status
        ? { status: status as 'DRAFT' | 'ACTIVE' | 'RECALLED' | 'EXPIRED' | 'AWAITING_LAB' }
        : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 200,
    include: {
      species: { select: { nameVi: true } },
      labTests: { select: { id: true, outcome: true } },
    },
  });

  return json({ batches });
});
