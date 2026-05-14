import { prisma } from '@dongy/db/client';

import { primaryClinicId, requireRole } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

export default async function PatientsPage() {
  const user = await requireRole(['DOCTOR', 'CLINIC_ADMIN', 'DISPENSER']);
  const clinicId = primaryClinicId(user);

  const patients = clinicId
    ? await prisma.patient.findMany({
        where: { clinicId, deletedAt: null },
        orderBy: { updatedAt: 'desc' },
        take: 100,
      })
    : [];

  return (
    <section>
      <header className="flex items-center justify-between">
        <h1 className="font-serif text-2xl text-ink-900">Bệnh nhân</h1>
        <button className="btn-primary" type="button">
          Thêm bệnh nhân
        </button>
      </header>

      <table className="mt-6 w-full text-sm">
        <thead className="text-left text-ink-500">
          <tr>
            <th className="py-2">Mã</th>
            <th>Họ tên</th>
            <th>Giới tính</th>
            <th>Năm sinh</th>
            <th>Cập nhật</th>
          </tr>
        </thead>
        <tbody>
          {patients.map((p) => (
            <tr key={p.id} className="border-t border-ink-700/10">
              <td className="py-2 font-mono text-xs">{p.code}</td>
              <td>{p.fullName}</td>
              <td>{p.gender}</td>
              <td>{p.birthYear}</td>
              <td className="text-ink-500">
                {p.updatedAt.toLocaleDateString('vi-VN')}
              </td>
            </tr>
          ))}
          {patients.length === 0 && (
            <tr>
              <td colSpan={5} className="py-6 text-center text-ink-500">
                Chưa có bệnh nhân nào.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}
