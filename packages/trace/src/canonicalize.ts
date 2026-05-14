import { sha256 } from '@noble/hashes/sha256';

import type { TracePayload } from './types';

/**
 * RFC 8785-style JSON Canonicalization: keys sorted lex, no whitespace,
 * strings JSON-escaped. This gives us a byte-stable representation that
 * a non-Node verifier can reproduce.
 *
 * We intentionally avoid pulling in a 50KB lib for this — the payload is
 * a small flat object so the rules we need are minimal.
 */
export function canonicalize(value: unknown): string {
  if (value === null || typeof value === 'number' || typeof value === 'boolean') {
    return JSON.stringify(value);
  }
  if (typeof value === 'string') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return '[' + value.map((v) => canonicalize(v)).join(',') + ']';
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).filter(
      ([, v]) => v !== undefined,
    );
    entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return (
      '{' +
      entries.map(([k, v]) => JSON.stringify(k) + ':' + canonicalize(v)).join(',') +
      '}'
    );
  }
  throw new Error(`canonicalize: unsupported value of type ${typeof value}`);
}

const HEX = '0123456789abcdef';

function toHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i]!;
    out += HEX[b >>> 4]! + HEX[b & 0x0f]!;
  }
  return out;
}

export function payloadHash(payload: TracePayload): string {
  const canon = canonicalize(payload);
  const digest = sha256(new TextEncoder().encode(canon));
  return toHex(digest);
}
