# Contributing

## Ground rules

1. **TCM-domain accuracy beats clever code.** If you are unsure whether a name / dose / preparation is correct, ask a thầy thuốc on the team — don't guess.
2. **Patient data never leaves the clinic boundary.** Every new query against `patients`, `encounters`, or `prescriptions` must filter by `clinic_id`. Reviewers will reject PRs that don't.
3. **No schema change without a migration.** `prisma migrate dev` produces the SQL; commit it. Hand-edited migrations are fine as long as they're committed.
4. **The trace signature is a public guarantee.** Any change to `TracePayload` shape or `canonicalize` is a coordinated event — bump the payload `v`, keep the old verifier working, and update `docs/architecture.md`.

## Workflow

```bash
git checkout -b feat/short-description
pnpm install
# ... code ...
pnpm format
pnpm lint
pnpm typecheck
pnpm test
git commit -m "feat(scope): subject"   # conventional commits
gh pr create --fill
```

CI must be green before merge. Squash-merge is the default.

## Project structure decisions worth knowing

- **One Next.js app**, not a microservice mesh. See `docs/architecture.md#why-a-single-deploy`.
- **Prisma over Drizzle** in v1. Drizzle's type-level work is excellent but Prisma's migration story + studio + adoption are easier for the clinical-IT-adjacent contributors we expect.
- **`pg-boss`, not Redis/Sidekiq.** Same Postgres → fewer moving parts, fewer secrets, simpler ops. Switch when we exceed ~50 jobs/s sustained.
- **No UI framework lock-in.** Tailwind + shadcn primitives only. Component libraries with their own theme engines are explicitly out.

## Adding a new herb species

Species are platform data, not supplier data. To add one:

1. Open a PR adding a row to `packages/db/prisma/seed.ts` (and any production data migration).
2. Provide at minimum `nameVi`, `nameLatin`, `plantPart`, dose range, and one reference (textbook page or DAV monograph).
3. A reviewer with `REVIEWER` role on staging confirms before merge.
