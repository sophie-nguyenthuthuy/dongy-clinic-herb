import { prisma } from '@dongy/db/client';

import { errorResponse, json, route } from '@/lib/api';
import { buildBatchPayload, verifyBatchQr } from '@/lib/trace';

export const GET = route(
  async (req) => {
    const qrId = decodeURIComponent(new URL(req.url).pathname.split('/').pop() ?? '');
    if (!qrId) return errorResponse('bad_request', 'qrId is required', 400);

    const batch = await prisma.herbBatch.findUnique({
      where: { qrId },
      select: { id: true, signature: true, signingKeyId: true, payloadHash: true, status: true },
    });
    if (!batch) return errorResponse('not_found', 'qrId not found', 404);

    const url = new URL(req.url);
    const k = url.searchParams.get('k');
    const s = url.searchParams.get('s');
    const h = url.searchParams.get('h');

    const verification =
      k && s && h ? await verifyBatchQr(qrId, s, h, k) : { ok: false, reason: 'no_signature' };

    const payload = await buildBatchPayload(batch.id);

    return json({
      payload,
      verification,
      status: batch.status,
    });
  },
  { scope: 'public' },
);
