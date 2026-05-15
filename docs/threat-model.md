# Threat model

The thing this product fights — counterfeit / adulterated herbs sold as verified Vietnamese product — is, at its core, an authentication problem dressed up as a marketplace.

## Assets

1. **Trust of the QR mark.** If a counterfeiter can mint QRs that our verifier accepts, the system has failed.
2. **Patient health records.** PHI under Vietnamese personal-data law (Decree 13/2023).
3. **Prescription integrity.** A modified prescription harms a real patient.
4. **Supplier reputation.** A wrongful recall or hijacked supplier account causes real economic damage.

## Actors

- **Counterfeiter**: wants to produce a working QR for a fake batch.
- **Compromised supplier insider**: can sign batches; might be coerced to sign fakes.
- **Compromised clinic insider**: can issue prescriptions; might exfiltrate patient records.
- **Network attacker**: between user and our server.
- **Curious patient**: not malicious, but their device may be insecure.

## Trust anchor

The trust anchor is the **set of Ed25519 public keys** published as `TRACE_VERIFYING_KEYS`. We commit to publishing this set to:

- The website footer (`/trust`).
- A signed git tag in this repo (so regulators can fetch historical sets).
- The Vietnam Drug Administration (DAV) upon request.

Anything signed by a key in that set is "official". Anything not signed by a key in that set is "unverified" in the public scanner UI.

## Attack ↔ control table

| #   | Attack                                                 | Control                                                                                                                                                            |
| --- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Counterfeiter prints a valid-looking QR for fake herbs | QR carries Ed25519 signature; verifier rejects unsigned/forged payloads. Hash mismatch flagged in UI.                                                              |
| 2   | Counterfeiter copies a real QR onto a different batch  | Acceptable — the QR points to the **real** lot. Buyer sees real lab certs; if the bag content is wrong, buyer can flag with us and we recall + invalidate.         |
| 3   | Counterfeiter copies QR but swaps the lab PDF on S3    | `documentSha` is part of the signed payload; modifying the PDF invalidates the signature.                                                                          |
| 4   | Counterfeiter MITMs the trace page                     | TLS-only; HSTS in `next.config`; signature verified server-side using payload from DB, not from URL.                                                               |
| 5   | Compromised supplier insider signs fake batches        | Lab tests are required (≥1 passing) before sign. Reviewer role can audit. Audit log immutable. Future: dual-signoff for batches over a quantity threshold.         |
| 6   | Stolen Ed25519 signing key                             | Rotate signing key, append revocation to `/trust` page, force recall on suspect batches. Verifying key set is small + versioned.                                   |
| 7   | Compromised clinic insider exfiltrates patient list    | All clinic-scoped tables filtered by `clinic_id` in RBAC layer. Row-level audit log captures bulk reads. Future: per-doctor rate limits on patient list endpoints. |
| 8   | Tampering of an issued prescription                    | Once `status=ISSUED`, the prescription is immutable; subsequent edits become new versions. Each version is signed by the prescriber.                               |
| 9   | Replay of signed QR after batch is recalled            | Server consults `status` — `RECALLED` batches show the red banner regardless of signature validity.                                                                |
| 10  | XSS in public trace page                               | Trace data is purely server-rendered, never `dangerouslySetInnerHTML`. CSP enforced.                                                                               |
| 11  | Patient device captures session cookie via XSS         | `HttpOnly`, `Secure`, `SameSite=Lax` cookies; auth via magic-link, no long-lived JWTs.                                                                             |
| 12  | SQL injection via search                               | All queries go through Prisma parameterised binders.                                                                                                               |

## Out of scope for v1

- Hardware-attested signing (HSM). Roadmap once revenue justifies it.
- Per-bag unique QR (vs per-batch QR). Adds production complexity for marginal benefit since lab certs are per-batch anyway.
- Blockchain anchoring of payload hashes. Cited frequently in marketing of competitors; concretely no extra security here vs our key set. Reconsider if a regulator requires it.

## Disclosure

Security issues to `security@dongy.local`. We commit to 72-hour triage and 30-day remediation for high-severity findings.
