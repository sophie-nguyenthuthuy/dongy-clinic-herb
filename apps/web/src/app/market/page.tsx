import { prisma } from '@dongy/db/client';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function MarketPage() {
  const products = await prisma.product.findMany({
    where: { status: 'ACTIVE', available: { gt: 0 } },
    include: {
      species: { select: { nameVi: true, nameLatin: true, plantPart: true } },
      supplier: { select: { name: true, province: true, gacpCertified: true } },
      batch: { select: { code: true, qrId: true, harvestedAt: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <header className="mb-8">
        <h1 className="font-serif text-3xl text-ink-900">Sàn dược liệu</h1>
        <p className="mt-2 text-ink-700">
          Mỗi sản phẩm gắn với <strong>một lô cụ thể</strong> đã có chứng chỉ
          kiểm nghiệm. Bấm vào mã QR để xem nguồn gốc.
        </p>
      </header>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {products.map((p) => (
          <article
            key={p.id}
            className="flex flex-col rounded-lg border border-ink-700/15 bg-white p-5"
          >
            <h2 className="font-serif text-lg text-ink-900">{p.species.nameVi}</h2>
            <p className="text-xs italic text-ink-500">{p.species.nameLatin}</p>
            <p className="mt-3 text-sm text-ink-700 line-clamp-3">{p.description}</p>

            <dl className="mt-4 space-y-1 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-500">Nhà cung cấp</dt>
                <dd>{p.supplier.name}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-500">Khu vực</dt>
                <dd>{p.supplier.province ?? '—'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-500">Mã lô</dt>
                <dd className="font-mono text-xs">{p.batch.code}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-500">Còn lại</dt>
                <dd>
                  {Number(p.available).toLocaleString('vi-VN')} {p.unit}
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex items-baseline justify-between">
              <span className="font-serif text-xl text-herb-700">
                {Number(p.priceVnd).toLocaleString('vi-VN')}₫
              </span>
              <span className="text-xs text-ink-500">/ {p.unit}</span>
            </div>

            <Link
              href={`/trace/${p.batch.qrId}`}
              className="mt-4 text-sm text-herb-700 underline-offset-4 hover:underline"
            >
              Xem truy xuất QR →
            </Link>
          </article>
        ))}
        {products.length === 0 && (
          <p className="col-span-full text-sm text-ink-500">
            Chưa có sản phẩm nào đang mở bán.
          </p>
        )}
      </div>
    </main>
  );
}
