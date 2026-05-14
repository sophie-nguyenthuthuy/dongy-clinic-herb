import { prisma } from '@dongy/db/client';

import { errorResponse, json, route } from '@/lib/api';
import { primarySupplierId, requireRole } from '@/lib/rbac';
import { signBatch } from '@/lib/trace';

export const POST = route(async (req) => {
  const user = await requireRole(['SUPPLIER', 'REVIEWER']);
  const id = new URL(req.url).pathname.split('/').slice(-2, -1)[0]!;

  const batch = await prisma.herbBatch.findUnique({
    where: { id },
    select: { id: true, supplierId: true, status: true, labTests: { select: { outcome: true } } },
  });
  if (!batch) return errorResponse('not_found', 'Batch not found', 404);

  const supplierId = primarySupplierId(user);
  const isReviewer = user.roles.some((r) => r.role === 'REVIEWER' || r.role === 'PLATFORM_ADMIN');
  if (!isReviewer && supplierId !== batch.supplierId) {
    return errorResponse('forbidden', 'Cannot sign batch outside your supplier', 403);
  }

  if (batch.labTests.length === 0) {
    return errorResponse(
      'no_lab_tests',
      'At least one passing lab test is required to sign a batch.',
      422,
    );
  }
  if (batch.labTests.some((l) => l.outcome === 'FAIL')) {
    return errorResponse(
      'failed_lab',
      'Batch has a failing lab test; recall the lot or upload a new test.',
      422,
    );
  }

  const { qrUrl } = await signBatch(id);
  return json({ qrUrl });
});
