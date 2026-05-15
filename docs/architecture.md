# Architecture

## One-line description

A single Next.js 15 app serves three audiences from one codebase, backed by Postgres + S3 and a small Ed25519 signing service: **clinics** (Clinic OS), **suppliers** (herb marketplace + traceability admin), and **the public** (trace pages reached by scanning a QR).

## Why a single deploy

Splitting into multiple services in v1 buys complexity, not scale. One Next.js app:

- Lets the trace page reuse the same DB client and signing keys as the back-office.
- Eliminates a service-to-service auth hop for the highest-traffic public page.
- Deploys atomically — if schema changes ship, all UIs see them at once.

Once we exceed ~50 req/s sustained on the public trace path, we'll split that route into its own read-replica-served deployment. The data model already supports this — the public trace API does not touch any clinic-scoped tables.

## High-level data flow

```
                  ┌─────────────────────────────┐
                  │     Public scanner          │
                  │ (any phone camera browser)  │
                  └──────────────┬──────────────┘
                                 │ GET /trace/{qrId}
                                 ▼
 ┌────────────┐   sign QR    ┌───────────────┐   read    ┌──────────────┐
 │ Supplier   │─────────────►│  Next.js web  │──────────►│  Postgres    │
 │ admin UI   │              │  (RSC + API)  │           │  (Prisma)    │
 └────────────┘              │               │           └──────────────┘
                             │               │   read    ┌──────────────┐
                             │               │──────────►│  S3 (MinIO)  │
                             │               │           │  certificates│
 ┌────────────┐   prescribe  │               │           └──────────────┘
 │ Clinic UI  │─────────────►│               │
 └────────────┘              └───────────────┘
```

## Tenancy model

There are three first-class tenants:

| Tenant   | Scoped tables                                                                  | Cross-tenant visibility     |
| -------- | ------------------------------------------------------------------------------ | --------------------------- |
| Clinic   | `patients`, `encounters`, `prescriptions`, `prescription_items`, `dispensings` | none — strictly partitioned |
| Supplier | `farms`, `herb_batches`, `lab_tests`, `products`, `orders` (as seller)         | none                        |
| Platform | `herb_species`, `users`, `audit_events`                                        | global                      |

Every row that belongs to a clinic or supplier carries `clinic_id` / `supplier_id`. `requireRole(...)` enforces scope at the RBAC layer — we _never_ query a tenant-scoped table without filtering on the tenant id.

## QR signing flow

1. Supplier creates a `HerbBatch` (status `DRAFT`).
2. Supplier uploads lab certificates — the PDF is stored in S3 with a content-addressed SHA-256 key.
3. Supplier (or a Reviewer) clicks "Sign batch":
   - The server builds a canonical `BatchTracePayload`.
   - Computes SHA-256 of the canonical bytes.
   - Signs the canonical bytes with the active Ed25519 private key.
   - Persists `signature`, `signing_key_id`, `payload_hash` on the row.
   - Returns the public QR URL: `https://dongy/trace/{qrId}?k=...&s=...&h=...`.
4. Supplier prints the QR on the bag.
5. End user scans → lands on `/trace/{qrId}` → server re-derives the payload, recomputes the hash, verifies the signature against the verifying-key set, and shows the result.

A regulator with the published verifying-key list can audit any QR offline by reading the URL parameters — they don't need our server to be reachable.

## Key rotation

`TRACE_VERIFYING_KEYS` is a JSON map of `keyId → base64 publicKey`. To rotate:

1. Generate a fresh keypair (`pnpm exec tsx scripts/gen-trace-key.ts`).
2. **Append** the new public key to `TRACE_VERIFYING_KEYS`. _Do not remove the old one._
3. Switch `TRACE_SIGNING_KEY` / `TRACE_SIGNING_KEY_ID` to the new key.
4. New batches sign with the new key; old batches keep verifying with the old key.

The keyset is small (one entry per key version) so we ship it via environment, not a separate JWKS endpoint, in v1.

## Audit log

Every state-changing action that touches a prescription, batch, or dispensing writes an `AuditEvent` row with `{actor, action, entityKind, entityId, diff}`. This is append-only and partitioned by month in production (see `ops/k8s/notes.md`).
