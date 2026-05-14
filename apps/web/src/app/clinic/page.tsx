import { prisma } from '@dongy/db/client';

import { primaryClinicId, requireRole } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

export default async function ClinicHomePage() {
  const user = await requireRole(['DOCTOR', 'CLINIC_ADMIN', 'DISPENSER']);
  const clinicId = primaryClinicId(user);

  const [patientCount, prescriptionCount, openPrescriptions] = clinicId
    ? await Promise.all([
        prisma.patient.count({ where: { clinicId, deletedAt: null } }),
        prisma.prescription.count({ where: { clinicId } }),
        prisma.prescription.count({ where: { clinicId, status: 'ISSUED' } }),
      ])
    : [0, 0, 0];

  return (
    <section>
      <h1 className="font-serif text-2xl text-ink-900">Tổng quan phòng khám</h1>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Bệnh nhân đang theo dõi" value={patientCount} />
        <Stat label="Tổng toa thuốc" value={prescriptionCount} />
        <Stat label="Đang chờ phát thuốc" value={openPrescriptions} />
      </div>

      <p className="mt-8 text-sm text-ink-500">
        Đăng nhập với vai trò: {user.roles.map((r) => r.role).join(', ')}
      </p>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-ink-700/10 bg-white p-5">
      <div className="text-xs uppercase tracking-wide text-ink-500">{label}</div>
      <div className="mt-2 font-serif text-3xl text-herb-700">{value}</div>
    </div>
  );
}
