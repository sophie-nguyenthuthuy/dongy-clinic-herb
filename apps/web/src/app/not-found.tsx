import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md px-6 py-16 text-center">
      <h1 className="font-serif text-3xl text-ink-900">404</h1>
      <p className="mt-2 text-ink-700">Không tìm thấy nội dung bạn cần.</p>
      <Link className="btn-primary mt-6 inline-flex" href="/">
        Về trang chủ
      </Link>
    </main>
  );
}
