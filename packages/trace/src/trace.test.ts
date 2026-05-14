import { describe, expect, it } from 'vitest';

import { canonicalize, payloadHash } from './canonicalize';
import { decodeQrUrl, encodeQrUrl } from './qr-url';
import { generateKeyPair, sign, verify } from './sign';
import type { BatchTracePayload } from './types';

const samplePayload: BatchTracePayload = {
  kind: 'batch',
  v: 1,
  qrId: 'qr_vn_hg_25_0001',
  batchCode: 'VN-HG-25-0001',
  speciesVi: 'Cam thảo',
  speciesLatin: 'Glycyrrhiza uralensis',
  plantPart: 'rễ',
  supplierSlug: 'htx-ha-giang',
  harvestedAt: '2025-03-15',
  signedAt: '2025-04-02T08:00:00.000Z',
  labCertsDigest: 'deadbeefcafebabe',
  originRegion: 'Hà Giang / Quản Bạ',
};

describe('canonicalize', () => {
  it('sorts keys deterministically', () => {
    const a = canonicalize({ b: 1, a: 2 });
    const b = canonicalize({ a: 2, b: 1 });
    expect(a).toBe(b);
    expect(a).toBe('{"a":2,"b":1}');
  });

  it('produces identical hashes for the same logical payload', () => {
    const h1 = payloadHash(samplePayload);
    const reordered: BatchTracePayload = { ...samplePayload };
    const h2 = payloadHash(reordered);
    expect(h1).toBe(h2);
  });

  it('drops undefined fields', () => {
    expect(canonicalize({ a: 1, b: undefined })).toBe('{"a":1}');
  });
});

describe('sign + verify', () => {
  it('round-trips an Ed25519 signature', async () => {
    const kp = await generateKeyPair();
    const keys = {
      activeKeyId: 'k1',
      privateKey: kp.privateKey,
      verifyingKeys: { k1: kp.publicKey },
    };
    const signed = await sign(samplePayload, keys);
    const result = await verify(signed, keys.verifyingKeys);
    expect(result.ok).toBe(true);
  });

  it('rejects a tampered payload', async () => {
    const kp = await generateKeyPair();
    const keys = {
      activeKeyId: 'k1',
      privateKey: kp.privateKey,
      verifyingKeys: { k1: kp.publicKey },
    };
    const signed = await sign(samplePayload, keys);
    const tampered = {
      ...signed,
      payload: { ...signed.payload, supplierSlug: 'evil-supplier' as const },
    };
    const result = await verify(tampered, keys.verifyingKeys);
    expect(result.ok).toBe(false);
    expect(result.reason).toBe('bad_signature');
  });

  it('rejects an unknown signing key', async () => {
    const kp = await generateKeyPair();
    const keys = {
      activeKeyId: 'k1',
      privateKey: kp.privateKey,
      verifyingKeys: { k1: kp.publicKey },
    };
    const signed = await sign(samplePayload, keys);
    const result = await verify(signed, { k2: kp.publicKey });
    expect(result.ok).toBe(false);
    expect(result.reason).toBe('unknown_key');
  });
});

describe('qr url codec', () => {
  it('round-trips', () => {
    const original = {
      host: 'https://dongy.local',
      qrId: 'qr_vn_hg_25_0001',
      keyId: 'k1',
      signature: 'YmFzZTY0c2lnbmF0dXJl',
      payloadHash: 'deadbeef',
    };
    const url = encodeQrUrl(original);
    expect(url).toContain('/trace/qr_vn_hg_25_0001');
    const decoded = decodeQrUrl(url);
    expect(decoded.qrId).toBe(original.qrId);
    expect(decoded.keyId).toBe(original.keyId);
    expect(decoded.payloadHash).toBe(original.payloadHash);
  });

  it('rejects a malformed URL', () => {
    expect(() => decodeQrUrl('https://dongy.local/not-trace')).toThrow();
  });
});
