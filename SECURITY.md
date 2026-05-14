# Security policy

## Reporting a vulnerability

Email **security@dongy.local** with:

- A clear reproduction (curl, screenshots, or a short PoC).
- The affected URL / commit / version.
- Your preferred handle for credit.

We commit to:

- An acknowledgement within **72 hours**.
- A status update at least every **7 days** until resolution.
- A fix or mitigation for high-severity issues within **30 days**.
- Public disclosure coordinated with you, with credit unless you prefer otherwise.

## Scope

In scope:

- The `dongy-clinic-herb` codebase in this repo.
- Production deployment at `dongy.vn` (when live) and `staging.dongy.vn`.
- The Ed25519 verification logic and key publication.

Out of scope:

- DoS by volumetric flood — we run behind a CDN/WAF in production; report sustained issues but expect no bounty.
- Findings that require a compromised supplier insider as a precondition (we model that explicitly in `docs/threat-model.md` and accept it).
- Findings in third-party services (MinIO, Postgres) — please report those upstream.

## Cryptography

- QR signing: Ed25519 (Edwards-curve, RFC 8032). 32-byte private keys, 64-byte signatures.
- Hashes: SHA-256.
- All transport: TLS 1.2+; HSTS preload eligible.

Pre-quantum-secure assumptions only in v1. If a regulator requires PQ signatures, we will dual-sign (Ed25519 + ML-DSA) and publish both keysets — the URL parameter format reserves room for additional signature attributes.

## Coordinated disclosure

We participate in coordinated disclosure with the Vietnam Drug Administration when a finding affects the public's ability to verify lab certificates.
