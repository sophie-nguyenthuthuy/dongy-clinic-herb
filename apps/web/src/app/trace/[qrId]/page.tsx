import { prisma } from '@dongy/db/client';
import { notFound } from 'next/navigation';

import { verifyBatchQr } from '@/lib/trace';

interface PageProps {
  params: Promise<{ qrId: string }>;
  searchParams: Promise<{ k?: string; s?: string; h?: string }>;
}

export const dynamic = 'force-dynamic';

export default async function TracePage({ params, searchParams }: PageProps) {
  const { qrId } = await params;
  const { k, s, h } = await searchParams;

  const batch = await prisma.herbBatch.findUnique({
    where: { qrId },
    include: {
      species: true,
      supplier: { select: { name: true, slug: true, gacpCertified: true, province: true } },
      farm: { select: { name: true, province: true, district: true, organic: true } },
      labTests: { orderBy: { testedAt: 'asc' } },
      custodyEvents: { orderBy: { occurredAt: 'asc' } },
    },
  });

  if (!batch) notFound();

  // Best-effort signature verification when the QR carries k/s/h.
  let verification: { ok: boolean; reason?: string } = { ok: false, reason: 'no_signature' };
  if (k && s && h) {
    const decodedSig = Buffer.from(
      s.replace(/-/g, '+').replace(/_/g, '/') +
        (s.length % 4 === 0 ? '' : '='.repeat(4 - (s.length % 4))),
      'base64',
    ).toString('base64');
    verification = await verifyBatchQr(qrId, decodedSig, h, k);
  }

  // Log the scan (best-effort, never block render).
  prisma.qrScan
    .create({
      data: {
        id: crypto.randomUUID(),
        qrId,
        ipHash: 'public',
        verified: verification.ok,
      },
    })
    .catch(() => undefined);

  const recalled = batch.status === 'RECALLED';

  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <p className="text-xs font-semibold uppercase tracking-wide text-herb-700">
        Truy xuất nguồn gốc dược liệu
      </p>
      <h1 className="mt-1 font-serif text-3xl text-ink-900">{batch.species.nameVi}</h1>
      <p className="text-sm italic text-ink-500">{batch.species.nameLatin}</p>

      <VerificationBanner verification={verification} recalled={recalled} />

      <Section title="Lô hàng">
        <KV label="Mã lô" value={batch.code} mono />
        <KV
          label="Bộ phận dùng"
          value={batch.species.plantPart}
        />
        <KV
          label="Ngày thu hoạch"
          value={batch.harvestedAt.toLocaleDateString('vi-VN')}
        />
        {batch.processingMethod && (
          <KV label="Sơ chế" value={batch.processingMethod} />
        )}
        <KV
          label="Khối lượng"
          value={`${Number(batch.quantityKg).toLocaleString('vi-VN')} kg`}
        />
      </Section>

      <Section title="Nhà cung cấp">
        <KV label="Đơn vị" value={batch.supplier.name} />
        {batch.supplier.gacpCertified && <Badge>GACP-WHO</Badge>}
        {batch.farm && (
          <>
            <KV label="Nông trại" value={batch.farm.name} />
            <KV
              label="Khu vực"
              value={[batch.farm.district, batch.farm.province].filter(Boolean).join(', ')}
            />
            {batch.farm.organic && <Badge>Canh tác hữu cơ</Badge>}
          </>
        )}
      </Section>

      <Section title={`Xét nghiệm (${batch.labTests.length})`}>
        {batch.labTests.length === 0 && (
          <p className="text-sm text-ink-500">Chưa có phiếu xét nghiệm.</p>
        )}
        <ul className="space-y-3">
          {batch.labTests.map((lt) => (
            <li
              key={lt.id}
              className="rounded-md border border-ink-700/10 bg-ink-700/5 px-3 py-2"
            >
              <div className="flex items-center justify-between">
                <span className="font-medium">{lt.kind.replaceAll('_', ' ')}</span>
                <span
                  className={
                    lt.outcome === 'PASS'
                      ? 'text-herb-700'
                      : lt.outcome === 'WARNING'
                        ? 'text-amber-700'
                        : 'text-red-700'
                  }
                >
                  {lt.outcome}
                </span>
              </div>
              <div className="text-xs text-ink-500">
                {lt.labName} · {lt.testedAt.toLocaleDateString('vi-VN')}
                {lt.labAccredit && <> · {lt.labAccredit}</>}
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Lịch sử lô (chain of custody)">
        <ol className="space-y-2 text-sm">
          {batch.custodyEvents.map((c) => (
            <li key={c.id} className="flex gap-3">
              <span className="w-32 shrink-0 text-ink-500">
                {c.occurredAt.toLocaleDateString('vi-VN')}
              </span>
              <span className="font-medium">{c.kind}</span>
              <span className="text-ink-500">{c.actorName}</span>
            </li>
          ))}
          {batch.custodyEvents.length === 0 && (
            <p className="text-sm text-ink-500">Chưa có sự kiện nào được ghi nhận.</p>
          )}
        </ol>
      </Section>

      <footer className="mt-10 text-xs text-ink-500">
        QR ID: <span className="font-mono">{batch.qrId}</span> · Khoá ký:{' '}
        <span className="font-mono">{batch.signingKeyId ?? '—'}</span>
      </footer>
    </main>
  );
}

function VerificationBanner({
  verification,
  recalled,
}: {
  verification: { ok: boolean; reason?: string };
  recalled: boolean;
}) {
  if (recalled) {
    return (
      <div className="mt-4 rounded-md border border-red-700/30 bg-red-50 px-3 py-2 text-sm text-red-700">
        ⚠️ Lô này <strong>đã bị thu hồi</strong>. Không nên sử dụng.
      </div>
    );
  }
  if (verification.ok) {
    return (
      <div className="mt-4 rounded-md border border-herb-600/30 bg-herb-50 px-3 py-2 text-sm text-herb-700">
        ✓ Chữ ký số <strong>hợp lệ</strong>. Dữ liệu khớp với hồ sơ gốc.
      </div>
    );
  }
  return (
    <div className="mt-4 rounded-md border border-amber-700/30 bg-amber-50 px-3 py-2 text-sm text-amber-700">
      ⚠️ Không xác minh được chữ ký (
      <span className="font-mono">{verification.reason ?? 'unknown'}</span>). Hãy
      kiểm tra lại nguồn gốc trước khi sử dụng.
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="font-serif text-lg text-ink-900">{title}</h2>
      <div className="mt-3 space-y-1.5">{children}</div>
    </section>
  );
}

function KV({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-ink-500">{label}</span>
      <span className={mono ? 'font-mono' : ''}>{value}</span>
    </div>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="ml-2 inline-flex rounded-full bg-herb-100 px-2 py-0.5 text-xs font-medium text-herb-700">
      {children}
    </span>
  );
}
