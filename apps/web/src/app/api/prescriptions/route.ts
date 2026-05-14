import { prisma, uuidv7 } from '@dongy/db';
import { PrescriptionCreateInput } from '@dongy/types';

import { errorResponse, json, parseBody, route } from '@/lib/api';
import { primaryClinicId, requireRole } from '@/lib/rbac';

export const POST = route(async (req) => {
  const user = await requireRole(['DOCTOR']);
  const clinicId = primaryClinicId(user);
  if (!clinicId) {
    return errorResponse('no_clinic', 'User has no clinic', 400);
  }

  const input = await parseBody(req, PrescriptionCreateInput);

  // Confirm the patient belongs to this clinic (tenant scoping).
  const patient = await prisma.patient.findFirst({
    where: { id: input.patientId, clinicId, deletedAt: null },
    select: { id: true },
  });
  if (!patient) return errorResponse('patient_not_found', 'Patient not found', 404);

  // Reject duplicate species in items (clear bug, easy to make).
  const speciesIds = new Set(input.items.map((i) => i.speciesId));
  if (speciesIds.size !== input.items.length) {
    return errorResponse(
      'duplicate_species',
      'Mỗi vị thuốc chỉ được kê một lần trong một toa.',
      400,
    );
  }

  // Cross-check doses against the species' allowed range.
  const species = await prisma.herbSpecies.findMany({
    where: { id: { in: [...speciesIds] } },
    select: { id: true, nameVi: true, doseMinG: true, doseMaxG: true },
  });
  const speciesById = new Map(species.map((s) => [s.id, s]));
  for (const item of input.items) {
    const sp = speciesById.get(item.speciesId);
    if (!sp) return errorResponse('unknown_species', `Vị thuốc không hợp lệ`, 400);
    if (sp.doseMaxG && item.dosePerThangG > Number(sp.doseMaxG)) {
      return errorResponse(
        'dose_too_high',
        `Liều ${sp.nameVi} vượt quá ${Number(sp.doseMaxG)}g/thang.`,
        422,
      );
    }
  }

  const id = uuidv7();
  const prescription = await prisma.$transaction(async (tx) => {
    return tx.prescription.create({
      data: {
        id,
        clinicId,
        patientId: input.patientId,
        ...(input.encounterId ? { encounterId: input.encounterId } : {}),
        prescriberId: user.id,
        status: 'DRAFT',
        thangCount: input.thangCount,
        ...(input.decoctionInstr ? { decoctionInstr: input.decoctionInstr } : {}),
        ...(input.notes ? { notes: input.notes } : {}),
        items: {
          create: input.items.map((it) => ({
            id: uuidv7(),
            speciesId: it.speciesId,
            position: it.position,
            dosePerThangG: it.dosePerThangG,
            ...(it.preparation ? { preparation: it.preparation } : {}),
            ...(it.notes ? { notes: it.notes } : {}),
          })),
        },
      },
      select: { id: true, status: true, version: true },
    });
  });

  await prisma.auditEvent.create({
    data: {
      id: uuidv7(),
      actorId: user.id,
      action: 'prescription.created',
      entityKind: 'prescription',
      entityId: prescription.id,
    },
  });

  return json({ prescription }, { status: 201 });
});
