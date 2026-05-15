# Changelog

Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Monorepo scaffolding with Turborepo + pnpm workspaces.
- Prisma schema covering Clinic OS (patients, encounters, prescriptions,
  dispensings) and Herb Marketplace (suppliers, batches, lab tests, products,
  orders) plus chain-of-custody and audit log.
- Ed25519 signed QR payload package (`@dongy/trace`) with RFC 8785-style
  canonicalization, key rotation support, and offline verification format.
- Next.js 15 app with public marketplace, public trace pages, clinic OS shell,
  and authentication via Auth.js (magic-link + dev OTP).
- RBAC layer with platform/clinic/supplier-scoped membership model.
- API routes for batch creation, signing, recall, and prescription creation
  with cross-checks against species dose ranges.
- Docker compose stack (Postgres + MinIO + MailHog), production Dockerfile,
  Kubernetes manifests, and GitHub Actions CI (lint, typecheck, test, build,
  audit, Trivy scan) + release workflow with SBOM/provenance.
- Architecture, threat model, data dictionary, and runbook docs.
