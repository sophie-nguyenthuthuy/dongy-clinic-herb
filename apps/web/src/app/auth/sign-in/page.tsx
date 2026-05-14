import { signIn } from '@/lib/auth';

export default function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>;
}) {
  return (
    <main className="mx-auto mt-24 max-w-md px-6">
      <h1 className="font-serif text-2xl text-ink-900">Đăng nhập</h1>
      <p className="mt-2 text-sm text-ink-500">
        Đường dẫn đăng nhập sẽ được gửi tới email của bạn.
      </p>

      <form
        action={async (formData) => {
          'use server';
          const params = await searchParams;
          await signIn('nodemailer', {
            email: String(formData.get('email')),
            redirectTo: params.from ?? '/clinic',
          });
        }}
        className="mt-6 space-y-4"
      >
        <label className="block">
          <span className="label">Email</span>
          <input
            type="email"
            name="email"
            required
            autoComplete="email"
            className="input"
          />
        </label>
        <button type="submit" className="btn-primary w-full">
          Gửi đường dẫn đăng nhập
        </button>
      </form>

      <p className="mt-6 text-xs text-ink-500">
        Môi trường phát triển: dùng provider <code>dev-otp</code> với email seed.
      </p>
    </main>
  );
}
