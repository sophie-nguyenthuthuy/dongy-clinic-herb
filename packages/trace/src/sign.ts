import * as ed from '@noble/ed25519';

import { canonicalize } from './canonicalize';
import type { KeyRing, TracePayload } from './types';

function fromBase64(b64: string): Uint8Array {
  return Uint8Array.from(Buffer.from(b64, 'base64'));
}

function toBase64(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString('base64');
}

export interface SignedTrace {
  readonly payload: TracePayload;
  readonly keyId: string;
  /** base64 Ed25519 signature over canonical payload bytes. */
  readonly signature: string;
}

export async function sign(payload: TracePayload, keys: KeyRing): Promise<SignedTrace> {
  const sk = fromBase64(keys.privateKey);
  if (sk.length !== 32) {
    throw new Error(`sign: private key must be 32 bytes, got ${sk.length}`);
  }
  const message = new TextEncoder().encode(canonicalize(payload));
  const sig = await ed.signAsync(message, sk);
  return { payload, keyId: keys.activeKeyId, signature: toBase64(sig) };
}

export interface VerifyResult {
  readonly ok: boolean;
  readonly reason?: 'unknown_key' | 'bad_signature' | 'bad_payload';
}

export async function verify(
  trace: SignedTrace,
  verifyingKeys: Readonly<Record<string, string>>,
): Promise<VerifyResult> {
  const pkB64 = verifyingKeys[trace.keyId];
  if (!pkB64) {
    return { ok: false, reason: 'unknown_key' };
  }
  let pk: Uint8Array;
  let sig: Uint8Array;
  let message: Uint8Array;
  try {
    pk = fromBase64(pkB64);
    sig = fromBase64(trace.signature);
    message = new TextEncoder().encode(canonicalize(trace.payload));
  } catch {
    return { ok: false, reason: 'bad_payload' };
  }
  const ok = await ed.verifyAsync(sig, message, pk);
  return ok ? { ok: true } : { ok: false, reason: 'bad_signature' };
}

export async function generateKeyPair(): Promise<{
  privateKey: string;
  publicKey: string;
}> {
  const sk = ed.utils.randomPrivateKey();
  const pk = await ed.getPublicKeyAsync(sk);
  return { privateKey: toBase64(sk), publicKey: toBase64(pk) };
}
