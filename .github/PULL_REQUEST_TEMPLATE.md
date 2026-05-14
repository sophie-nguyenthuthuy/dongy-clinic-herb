## What

<!-- One paragraph: what does this change do? -->

## Why

<!-- Link to issue / context. What problem is solved? -->

## How

<!-- Notable implementation choices, trade-offs, things a reviewer should know. -->

## Checklist

- [ ] Tests added or updated
- [ ] `pnpm lint` + `pnpm typecheck` + `pnpm test` pass locally
- [ ] Schema changes include a Prisma migration
- [ ] Touches `packages/trace`? Coordinated payload version bump or backward compat confirmed
- [ ] Touches `patients` / `encounters` / `prescriptions`? Confirmed clinic_id scoping
- [ ] Docs updated (`README`, `docs/`, in-code comments where the *why* isn't obvious)

## Screenshots / output

<!-- For UI changes, include before/after. For CLI/API changes, include output. -->
