import { prisma } from '@dongy/db/client';

import { primaryClinicId, requireRole } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

const STATUS_LABEL: Record<string, string> = {
  DRAFT: 'Nháp',
  ISSUED: 'Đã kê',
  DISPENSED: 'Đã phát',
  CANCELLED: 'Đã huỷ',
};

export default async function PrescriptionsPage() {
  const user = await requireRole(['DOCTOR', 'CLINIC_ADMIN', 'DISPENSER']);
  const clinicId = primaryClinicId(user);

  const prescriptions = clinicId
    ? await prisma.prescription.findMany({
        where: { clinicId },
        orderBy: { updatedAt: 'desc' },
        take: 100,
        include: {
          patient: { select: { fullName: true, code: true } },
          prescriber: { select: { name: true } },
          items: { select: { id: true } },
        },
      })
    : [];

  return (
    <section>
      <header className="flex items-center justify-between">
        <h1 className="font-serif text-2xl text-ink-900">Toa thuốc</h1>
        <button className="btn-primary" type="button">
          Soạn toa mới
        </button>
      </header>

      <table className="mt-6 w-full text-sm">
        <thead className="text-left text-ink-500">
          <tr>
            <th className="py-2">Bệnh nhân</th>
            <th>Bác sĩ kê</th>
            <th>Số vị</th>
            <th>Số thang</th>
            <th>Trạng thái</th>
            <th>Cập nhật</th>
          </tr>
        </thead>
        <tbody>
          {prescriptions.map((p) => (
            <tr key={p.id} className="border-t border-ink-700/10">
              <td className="py-2">
                {p.patient.fullName}{' '}
                <span className="font-mono text-xs text-ink-500">{p.patient.code}</span>
              </td>
              <td>{p.prescriber.name}</td>
              <td>{p.items.length}</td>
              <td>{p.thangCount}</td>
              <td>{STATUS_LABEL[p.status] ?? p.status}</td>
              <td className="text-ink-500">
                {p.updatedAt.toLocaleDateString('vi-VN')}
              </td>
            </tr>
          ))}
          {prescriptions.length === 0 && (
            <tr>
              <td colSpan={6} className="py-6 text-center text-ink-500">
                Chưa có toa thuốc nào.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}
