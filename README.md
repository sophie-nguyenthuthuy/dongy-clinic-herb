# Đông Y Clinic OS + Herb Supply

Production-grade platform that bundles two systems for Vietnamese traditional medicine:

1. **Clinic OS** — patient records, TCM diagnosis (pulse / tongue / syndrome), standardized prescriptions, dispensing, follow-ups.
2. **Herb Marketplace** — vetted dược liệu (medicinal herbs) with **end-to-end QR traceability** to fight the flood of counterfeit / Chinese-origin product passed off as Vietnamese.

Every batch of herbs that moves through the marketplace carries a cryptographically signed QR code. Scanning the QR (no app required — works in any browser) reveals: origin farm, harvest date, processing facility, lab test certificates (heavy metals, pesticides, microbial), and the chain-of-custody from soil to shelf.

---

## Why this exists

- TCM practitioners write prescriptions in free-form notes — no structured database, hard to audit, hard to refill, hard to research.
- Patients buy thuốc nam (herbs) from open markets and have no way to verify the species, origin, or safety. Counterfeit / adulterated herbs from across the border are sold as native Vietnamese product at a premium.
- Clinics that _do_ want clean supply have no integrated way to source verified batches and tie them back to a specific patient's prescription.

This platform solves both ends — and ties them together so a prescription written in the Clinic OS can be filled with traceable batches from the Marketplace, with the trace receipt printed on the patient's bag.

---

## Stack

| Layer      | Choice                        | Why                                                                       |
| ---------- | ----------------------------- | ------------------------------------------------------------------------- |
| Runtime    | Node.js 20 LTS                | Long-term support, native fetch, stable test runner                       |
| Framework  | Next.js 15 (App Router)       | Single deployment for clinic UI, marketplace, public trace pages, and API |
| Language   | TypeScript 5.6 (strict)       | Type-safe schema → API → UI                                               |
| DB         | PostgreSQL 16                 | JSONB for TCM diagnosis fields, GIN indexes for full-text on herb names   |
| ORM        | Prisma 5                      | Schema-first migrations, generated types                                  |
| Auth       | Auth.js v5 + RBAC middleware  | Email magic link + OTP for clinics; supplier accounts via invite          |
| QR signing | Ed25519 (libsodium)           | Compact signatures fit comfortably in a QR; rotatable key set             |
| UI         | Tailwind + shadcn/ui          | Accessible primitives, fast to iterate                                    |
| Storage    | S3-compatible (MinIO in dev)  | Lab certificates, product photos                                          |
| Search     | Postgres `pg_trgm` + tsvector | No second datastore until we have to                                      |
| Queue      | pg-boss                       | Same DB — no Redis required for v1                                        |
| Tests      | Vitest + Playwright           | Unit + browser E2E                                                        |
| Build      | Turborepo + pnpm              | Cached builds, strict workspace boundaries                                |
| CI         | GitHub Actions                | Lint, typecheck, test, build, scan, migrate-check                         |
| Deploy     | Docker + Kubernetes manifests | Cloud-agnostic; runs on a single VM too                                   |

---

## Repository layout

```
.
├── apps/
│   └── web/                  # Next.js 15 — clinic, marketplace, trace, API
├── packages/
│   ├── db/                   # Prisma schema, migrations, seed
│   ├── trace/                # QR sign/verify + trace payload codec
│   ├── ui/                   # Shared shadcn/ui components
│   ├── types/                # Cross-package TS types
│   └── config/               # Shared eslint, tsconfig presets
├── ops/
│   ├── docker/               # Dockerfile, compose for local stack
│   └── k8s/                  # Manifests for staging / prod
├── docs/                     # Architecture, threat model, data dictionary
├── scripts/                  # One-off operational scripts
├── tests/
│   ├── unit/                 # Cross-package unit tests
│   └── e2e/                  # Playwright flows
└── .github/workflows/        # CI
```

---

## Quick start

Requires `pnpm@9`, `node@20`, `docker`.

```bash
pnpm install
cp .env.example .env
docker compose -f ops/docker/compose.yml up -d   # postgres + minio
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Then open:

- http://localhost:3000 — marketplace storefront
- http://localhost:3000/clinic — clinic OS (login required)
- http://localhost:3000/trace/{qrId} — public trace page (scanned by patients)

Seed users:

| Email                   | Role             |
| ----------------------- | ---------------- |
| `admin@dongy.local`     | `PLATFORM_ADMIN` |
| `doctor@clinic.local`   | `DOCTOR`         |
| `supplier@farm.local`   | `SUPPLIER`       |
| `patient@example.local` | `PATIENT`        |

OTP code in dev: check the terminal running `pnpm dev`.

---

## Core flows

### 1. Standardized prescription (toa thuốc)

A doctor sees a patient → records TCM diagnosis (mạch / lưỡi / hội chứng) → composes a prescription from the herb catalogue with dose, unit, and decoction instructions. The prescription is versioned and signed by the prescribing doctor.

### 2. Dispense against traceable batches

When the prescription is filled, the dispenser scans QR codes of the actual batches used. The system records `(prescription_item, batch, quantity)` so a patient can later look up exactly which farm-lot of `Cam thảo` went into their bag.

### 3. Public QR trace page

Anyone scans the QR on a bag of herbs → lands on `/trace/{qrId}` → sees:

- Species (Vietnamese + Latin + Han-Viet)
- Origin farm + GPS region
- Harvest date + processing facility
- Lab certificates (PDF, hash anchored)
- Chain-of-custody events
- Signature status (✓ verified by platform key #N)

### 4. Supplier onboarding

Suppliers register → upload GACP/GMP-WHO certificates → platform reviewer approves → supplier can create batches and list products. Every batch must have at least one lab test on file to go live.

---

## Security & compliance

- Patient data partitioned per clinic — no cross-tenant queries possible at the ORM layer.
- Audit log for every prescription mutation (`who`, `when`, `before`, `after`).
- QR signatures use rotatable Ed25519 key sets; old keys remain verifiable.
- Lab certificate PDFs are content-addressed (SHA-256); the hash is part of the signed QR payload, so swapping the PDF invalidates the trace.
- See [`docs/threat-model.md`](docs/threat-model.md) for the full model.

---

## License

Business Source License 1.1 — free for clinics under 5 practitioners; commercial license for larger deployments. See [`LICENSE`](LICENSE).
