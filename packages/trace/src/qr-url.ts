/**
 * QR URL format:
 *   https://{host}/trace/{qrId}?k={keyId}&s={sigBase64Url}&h={payloadHashHex}
 *
 * The QR is intentionally just a URL. Any phone camera → browser → trace
 * page. No app install, no proprietary scanner. The server fetches the
 * full payload from the DB by `qrId`, recomputes the hash, then checks
 * that:
 *   1. the supplied `h` matches the recomputed hash,
 *   2. the signature `s` (verified with public key `k`) is valid.
 *
 * Putting the signature in the URL means anyone with the QR alone can
 * verify offline (with our published verifier + key list) — useful for
 * regulators auditing seized goods.
 */
export interface QrUrl {
  readonly host: string;
  readonly qrId: string;
  readonly keyId: string;
  readonly signature: string;
  readonly payloadHash: string;
}

function toB64Url(bytes: Uint8Array | string): string {
  const buf = typeof bytes === 'string' ? Buffer.from(bytes, 'base64') : Buffer.from(bytes);
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64Url(s: string): string {
  const pad = s.length % 4 === 0 ? '' : '='.repeat(4 - (s.length % 4));
  return Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/') + pad, 'base64').toString('base64');
}

export function encodeQrUrl(url: QrUrl): string {
  const base = url.host.replace(/\/$/, '');
  const params = new URLSearchParams({
    k: url.keyId,
    s: toB64Url(url.signature),
    h: url.payloadHash,
  });
  return `${base}/trace/${encodeURIComponent(url.qrId)}?${params.toString()}`;
}

export function decodeQrUrl(raw: string): QrUrl {
  const u = new URL(raw);
  const match = u.pathname.match(/^\/trace\/([^/]+)\/?$/);
  if (!match) {
    throw new Error('decodeQrUrl: pathname does not match /trace/{qrId}');
  }
  const k = u.searchParams.get('k');
  const s = u.searchParams.get('s');
  const h = u.searchParams.get('h');
  if (!k || !s || !h) {
    throw new Error('decodeQrUrl: missing k/s/h query params');
  }
  return {
    host: `${u.protocol}//${u.host}`,
    qrId: decodeURIComponent(match[1]!),
    keyId: k,
    signature: fromB64Url(s),
    payloadHash: h,
  };
}
