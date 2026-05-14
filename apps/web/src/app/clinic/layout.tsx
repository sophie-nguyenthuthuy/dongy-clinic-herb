import Link from 'next/link';
import { redirect } from 'next/navigation';

import { auth } from '@/lib/auth';

const nav = [
  { href: '/clinic', label: 'Tổng quan' },
  { href: '/clinic/patients', label: 'Bệnh nhân' },
  { href: '/clinic/prescriptions', label: 'Toa thuốc' },
];

export default async function ClinicLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) {
    redirect('/auth/sign-in?from=/clinic');
  }
  const roles = session.user.roles ?? [];
  const isClinicMember = roles.some(
    (r) =>
      r.role === 'DOCTOR' ||
      r.role === 'DISPENSER' ||
      r.role === 'CLINIC_ADMIN' ||
      r.role === 'PLATFORM_ADMIN',
  );
  if (!isClinicMember) redirect('/');

  return (
    <div className="grid min-h-screen grid-cols-[220px_1fr]">
      <aside className="border-r border-ink-700/10 bg-ink-700/5 p-4">
        <div className="font-serif text-lg text-herb-700">Đông Y · Clinic</div>
        <p className="mt-1 text-xs text-ink-500">{session.user.email}</p>
        <nav className="mt-6 space-y-1 text-sm">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="block rounded-md px-3 py-1.5 hover:bg-white"
            >
              {n.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="p-6">{children}</main>
    </div>
  );
}
