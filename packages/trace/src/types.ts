/**
 * The trace payload is what gets cryptographically signed and what an
 * offline verifier (e.g. a Vietnamese-language verifier app, or a
 * regulator's tool) can independently check.
 *
 * Keep the payload small — it's hashed and signed, and the hash is
 * embedded in the QR. The full payload itself lives in our database
 * and is served from /trace/{qrId}.
 */

export interface BatchTracePayload {
  readonly kind: 'batch';
  /** Schema version. Bump when the canonical shape changes. */
  readonly v: 1;
  /** Stable QR id (public). */
  readonly qrId: string;
  /** Batch code (human-readable). */
  readonly batchCode: string;
  /** Vietnamese name of the species, normalized. */
  readonly speciesVi: string;
  /** Latin name of the species, for cross-reference. */
  readonly speciesLatin: string;
  /** Plant part. */
  readonly plantPart: string;
  /** Supplier slug — the public id of the supplier. */
  readonly supplierSlug: string;
  /** ISO date of harvest. */
  readonly harvestedAt: string;
  /** ISO date when this payload was signed. */
  readonly signedAt: string;
  /** SHA-256 hex of the concatenated lab certificate SHAs. */
  readonly labCertsDigest: string;
  /** Optional GPS region (province/district), not exact coordinates. */
  readonly originRegion?: string;
}

export interface DispenseTracePayload {
  readonly kind: 'dispense';
  readonly v: 1;
  readonly qrId: string;
  readonly clinicSlug: string;
  readonly dispensedAt: string;
  /** Hashes of the batch payloads that were used to fill the prescription. */
  readonly batchPayloadHashes: readonly string[];
  /** Hash of the prescription record (not the patient identity). */
  readonly prescriptionHash: string;
}

export type TracePayload = BatchTracePayload | DispenseTracePayload;

export interface KeyRing {
  /** Active signing key id. */
  readonly activeKeyId: string;
  /** Base64 raw private key (Ed25519, 32 bytes). */
  readonly privateKey: string;
  /** Map of keyId → base64 public key. Verifiers need the full set. */
  readonly verifyingKeys: Readonly<Record<string, string>>;
}
