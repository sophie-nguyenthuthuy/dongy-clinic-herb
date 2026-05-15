# Runbook

## Local first run

```bash
pnpm install
cp .env.example .env
docker compose -f ops/docker/compose.yml up -d
# wait for postgres to be healthy
pnpm db:migrate
pnpm db:seed

# Generate trace signing keypair and paste the output into .env
pnpm exec tsx scripts/gen-trace-key.ts

pnpm dev
```

## Common ops

### Rotate the QR signing key

1. Generate new key: `pnpm exec tsx scripts/gen-trace-key.ts kN`
2. Update the secret manager so `TRACE_VERIFYING_KEYS` contains **both** old and new public keys.
3. Switch `TRACE_SIGNING_KEY` and `TRACE_SIGNING_KEY_ID` to the new key.
4. Roll deployment.
5. Old QRs continue to verify; new batches sign with the new key.

### Recall a batch

```bash
curl -X POST https://dongy/.../api/batches/{id}/recall \
  -H 'Authorization: ...' \
  -d '{"reason":"Aflatoxin detected on retest 2025-06-12"}'
```

This sets `status=RECALLED`, archives all linked products, and writes a `CustodyEvent` of kind `RECALLED`. Existing QRs continue to scan but the trace page shows the red banner.

### Re-run migrations against staging

```bash
DATABASE_URL=... pnpm --filter @dongy/db run migrate:deploy
```

### Investigate a suspect QR scan spike

```sql
SELECT date_trunc('hour', scanned_at) AS hr, count(*) AS scans
FROM qr_scans
WHERE qr_id = 'qr_vn_hg_25_0001'
GROUP BY 1 ORDER BY 1 DESC LIMIT 24;
```

If a single QR shows orders-of-magnitude more scans than peers in the same batch family, consider it likely cloned and contact the supplier.

## On-call playbook

| Symptom                                                 | First action                                                                    |
| ------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `/api/health` returns 503                               | Check `dongy-db-migrate` job logs; check Postgres pod / RDS status              |
| All QR scans show `bad_signature`                       | Suspect: `TRACE_VERIFYING_KEYS` reverted. Diff env against the previous deploy. |
| Marketplace shows zero products despite known inventory | Check that the seed/migrate job ran; check `products.status` distribution.      |
| Sudden 5xx on `/clinic/*`                               | Likely auth: check Auth.js logs, then `sessions` row count vs steady state.     |

## Backups

- Postgres: daily logical dump + weekly base backup, 30-day retention.
- S3 lab certs: versioned bucket with lifecycle rule moving non-current versions to Glacier after 90 days.
- Audit log: dumped to cold storage monthly. Required by Decree 13.
