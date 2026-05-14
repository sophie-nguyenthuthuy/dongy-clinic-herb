import { createHash } from 'node:crypto';

import { prisma } from '@dongy/db/client';
import {
  encodeQrUrl,
  payloadHash,
  sign,
  verify,
  type BatchTracePayload,
} from '@dongy/trace';

import { env, verifyingKeys } from './env';

function keyRing() {
  const e = env();
  return {
    activeKeyId: e.TRACE_SIGNING_KEY_ID,
    privateKey: e.TRACE_SIGNING_KEY,
    verifyingKeys: verifyingKeys(),
  };
}

export async function buildBatchPayload(batchId: string): Promise<BatchTracePayload> {
  const batch = await prisma.herbBatch.findUnique({
    where: { id: batchId },
    include: {
      supplier: { select: { slug: true } },
      species: { select: { nameVi: true, nameLatin: true, plantPart: true } },
      labTests: { select: { documentSha: true }, orderBy: { testedAt: 'asc' } },
      farm: { select: { province: true, district: true } },
    },
  });
  if (!batch) throw new Error(`buildBatchPayload: batch ${batchId} not found`);

  const labCertsDigest = createHash('sha256')
    .update(batch.labTests.map((l) => l.documentSha).join('|'))
    .digest('hex');

  const originRegion = batch.farm
    ? [batch.farm.province, batch.farm.district].filter(Boolean).join(' / ')
    : undefined;

  return {
    kind: 'batch',
    v: 1,
    qrId: batch.qrId,
    batchCode: batch.code,
    speciesVi: batch.species.nameVi,
    speciesLatin: batch.species.nameLatin,
    plantPart: batch.species.plantPart,
    supplierSlug: batch.supplier.slug,
    harvestedAt: batch.harvestedAt.toISOString().slice(0, 10),
    signedAt: new Date().toISOString(),
    labCertsDigest,
    ...(originRegion ? { originRegion } : {}),
  };
}

/**
 * Sign a batch — persists signature + hash on the batch row.
 * Caller is responsible for authorization (only PLATFORM_REVIEWER / SUPPLIER
 * with active status should reach this).
 */
export async function signBatch(batchId: string): Promise<{ qrUrl: string }> {
  const payload = await buildBatchPayload(batchId);
  const signed = await sign(payload, keyRing());
  const hash = payloadHash(payload);

  await prisma.herbBatch.update({
    where: { id: batchId },
    data: {
      signedAt: new Date(),
      signingKeyId: signed.keyId,
      signature: signed.signature,
      payloadHash: hash,
      status: 'ACTIVE',
    },
  });

  const qrUrl = encodeQrUrl({
    host: env().APP_BASE_URL,
    qrId: payload.qrId,
    keyId: signed.keyId,
    signature: Buffer.from(signed.signature, 'base64').toString('base64'),
    payloadHash: hash,
  });

  return { qrUrl };
}

export async function verifyBatchQr(
  qrId: string,
  providedSignature: string,
  providedHash: string,
  providedKeyId: string,
): Promise<{ ok: boolean; reason?: string; payload?: BatchTracePayload }> {
  const batch = await prisma.herbBatch.findUnique({ where: { qrId } });
  if (!batch || !batch.signature || !batch.payloadHash) {
    return { ok: false, reason: 'not_found' };
  }
  if (batch.status === 'RECALLED') {
    return { ok: false, reason: 'recalled' };
  }
  if (batch.payloadHash !== providedHash) {
    return { ok: false, reason: 'hash_mismatch' };
  }

  const payload = await buildBatchPayload(batch.id);
  const result = await verify(
    { payload, keyId: providedKeyId, signature: providedSignature },
    verifyingKeys(),
  );
  return result.ok
    ? { ok: true, payload }
    : { ok: false, reason: result.reason ?? 'verify_failed' };
}
