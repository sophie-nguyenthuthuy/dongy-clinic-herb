# Data dictionary

Quick reference for the non-obvious columns. Full source of truth is `packages/db/prisma/schema.prisma`.

## `herb_species`

The canonical catalogue. Suppliers reference these but do not create them — preventing the synonym explosion you see when every vendor types "đương quy" / "Đương quy" / "đương qui" themselves.

- `name_vi` — _single canonical_ Vietnamese name. Synonyms live in a future `herb_species_synonym` table.
- `tcm_meridians` — Postgres text[] of the meridians (kinh) the herb enters: `tâm`, `phế`, `tỳ`, `vị`, etc.
- `dose_min_g` / `dose_max_g` — per-day guidance. Used by the prescription API to flag clinically improbable doses.

## `herb_batches`

The atomic unit of traceability.

- `code` — human-readable identifier, format `VN-{province?}-{yy}-{nnnn}`.
- `qr_id` — opaque, URL-safe id used as the QR's path segment. Never reused.
- `signature` / `signing_key_id` / `payload_hash` — populated when the batch is signed. A batch with `signature=NULL` is unsigned and the trace page shows the unverified banner.
- `status`:
  - `DRAFT` — created, not signed.
  - `AWAITING_LAB` — has been submitted for review but no passing lab on file.
  - `ACTIVE` — signed and sellable.
  - `RECALLED` — recall reason is in `recall_reason`. Products auto-archived. Trace page shows red.
  - `EXPIRED` — past shelf life.

## `prescriptions`

- `thang_count` — number of daily decoction packets ordered. Each `thang` uses the doses defined in `prescription_items.dose_per_thang_g`.
- `signature` — base64 Ed25519 signature over `canonicalize({ id, version, items: [...] })`. Once signed, the prescription is immutable; further edits create a new `version`.

## `dispensings`

The mapping from a prescription to _which actual batches_ were used to fill it. This is what lets a patient with the receipt QR look up the lab certificate for every gram of `Cam thảo` in their bag.

- `receipt_qr_id` — printed on the patient bag. Distinct from a batch QR; routes to a multi-batch view.

## `custody_events`

Append-only per-batch log. `hash` is the SHA-256 of the canonical record concatenated with `prev_hash`, forming a per-batch hash chain that cannot be reordered or backdated without detection.

## `audit_events`

Server-side log of every meaningful state mutation. Retained for 7 years by default (Vietnamese medical record retention).

- `entity_kind` / `entity_id` — polymorphic pointer.
- `diff` — JSONB `{before, after}`. Optional; some events are creation/deletion only.

## `qr_scans`

Anonymized log of public trace-page hits. Used for fraud heuristics ("this QR was scanned 12,000 times in one day from one /24" → likely cloned print). `ip_hash` is SHA-256 with a daily-rotated salt — neither raw IP nor stable user fingerprint is stored.
