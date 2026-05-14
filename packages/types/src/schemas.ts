import { z } from 'zod';

export const VietnameseName = z
  .string()
  .min(1)
  .max(200)
  .regex(/^[\p{L}\p{N}\s.,()'/–-]+$/u, 'Tên không hợp lệ');

export const PhoneVn = z
  .string()
  .regex(/^(\+84|0)\d{9,10}$/, 'Số điện thoại không hợp lệ');

/** Patient intake input shape (clinic-facing). */
export const PatientCreateInput = z.object({
  fullName: VietnameseName,
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  birthYear: z.number().int().min(1900).max(new Date().getFullYear()),
  phone: PhoneVn.optional(),
  addressLine: z.string().max(500).optional(),
  notes: z.string().max(2000).optional(),
});
export type PatientCreateInput = z.infer<typeof PatientCreateInput>;

/** Encounter intake: TCM-shaped diagnosis blob. */
export const TcmDiagnosis = z.object({
  pulse: z
    .object({
      left: z.string().max(80).optional(),
      right: z.string().max(80).optional(),
      rate: z.number().int().min(20).max(220).optional(),
    })
    .partial(),
  tongue: z
    .object({
      body: z.string().max(120).optional(),
      coating: z.string().max(120).optional(),
    })
    .partial(),
  inspection: z.string().max(2000).optional(),
  inquiry: z.string().max(2000).optional(),
  palpation: z.string().max(2000).optional(),
});
export type TcmDiagnosis = z.infer<typeof TcmDiagnosis>;

export const EncounterCreateInput = z.object({
  patientId: z.string().uuid(),
  chiefComplaint: z.string().max(500).optional(),
  occurredAt: z.coerce.date(),
  diagnosis: TcmDiagnosis,
  syndrome: z.string().max(200).optional(),
});
export type EncounterCreateInput = z.infer<typeof EncounterCreateInput>;

export const PrescriptionItemInput = z.object({
  speciesId: z.string().uuid(),
  position: z.number().int().nonnegative(),
  dosePerThangG: z.number().positive().max(500),
  preparation: z.string().max(120).optional(),
  notes: z.string().max(500).optional(),
});

export const PrescriptionCreateInput = z.object({
  patientId: z.string().uuid(),
  encounterId: z.string().uuid().optional(),
  thangCount: z.number().int().min(1).max(60),
  decoctionInstr: z.string().max(1000).optional(),
  notes: z.string().max(2000).optional(),
  items: z.array(PrescriptionItemInput).min(1).max(40),
});
export type PrescriptionCreateInput = z.infer<typeof PrescriptionCreateInput>;

export const BatchCreateInput = z.object({
  speciesId: z.string().uuid(),
  farmId: z.string().uuid().optional(),
  harvestedAt: z.coerce.date(),
  processedAt: z.coerce.date().optional(),
  processingMethod: z.string().max(200).optional(),
  quantityKg: z.number().positive().max(100_000),
  unitPriceVnd: z.number().positive().max(1_000_000_000).optional(),
});
export type BatchCreateInput = z.infer<typeof BatchCreateInput>;

export const LabTestCreateInput = z.object({
  batchId: z.string().uuid(),
  kind: z.enum([
    'HEAVY_METALS',
    'PESTICIDES',
    'MICROBIAL',
    'AFLATOXIN',
    'MOISTURE',
    'ACTIVE_COMPOUND',
    'IDENTITY_DNA',
  ]),
  outcome: z.enum(['PASS', 'FAIL', 'WARNING']),
  labName: z.string().min(1).max(200),
  labAccredit: z.string().max(80).optional(),
  testedAt: z.coerce.date(),
  results: z.record(z.union([z.number(), z.string(), z.boolean()])),
  documentKey: z.string().min(1),
  documentSha: z.string().regex(/^[a-f0-9]{64}$/),
});
export type LabTestCreateInput = z.infer<typeof LabTestCreateInput>;
