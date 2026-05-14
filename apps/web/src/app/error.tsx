'use client';

export default function GlobalError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-md px-6 py-16">
      <h1 className="font-serif text-2xl text-ink-900">Có lỗi xảy ra</h1>
      <p className="mt-2 text-sm text-ink-500">{error.message}</p>
      <button onClick={() => reset()} className="btn-primary mt-6">
        Thử lại
      </button>
    </main>
  );
}
