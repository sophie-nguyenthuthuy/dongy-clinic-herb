import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-16">
      <header className="mb-12">
        <p className="text-sm font-semibold tracking-wide text-herb-700 uppercase">
          Đông Y · Phòng khám & Dược liệu
        </p>
        <h1 className="mt-2 font-serif text-4xl text-ink-900">
          Toa thuốc chuẩn hóa. Dược liệu truy xuất bằng QR.
        </h1>
        <p className="mt-4 max-w-2xl text-ink-700">
          Một nền tảng cho phòng khám đông y / thầy thuốc nam: quản lý bệnh án,
          biên soạn toa thuốc, và đặt dược liệu từ nguồn đã được kiểm định —
          mỗi lô có mã QR truy xuất từ nông trại đến tay người bệnh.
        </p>
      </header>

      <section className="grid gap-6 md:grid-cols-2">
        <Card
          href="/market"
          title="Sàn dược liệu"
          body="Cam thảo, đương quy, hoàng kỳ… từ HTX & nông trại được cấp GACP. Mỗi lô có chứng chỉ kiểm nghiệm và mã QR."
        />
        <Card
          href="/clinic"
          title="Clinic OS"
          body="Bệnh án, mạch / lưỡi / hội chứng, toa thuốc có chữ ký số, sổ phát thuốc và theo dõi tái khám."
        />
        <Card
          href="/trace"
          title="Truy xuất QR"
          body="Quét mã trên bao thuốc → biết ngay nguồn gốc lô, ngày thu hoạch, phiếu xét nghiệm và chữ ký xác thực."
        />
        <Card
          href="/auth/sign-in"
          title="Đăng nhập"
          body="Bác sĩ, dược sĩ, nhà cung cấp đăng nhập bằng email + mã OTP."
        />
      </section>

      <footer className="mt-16 border-t border-ink-700/10 pt-6 text-sm text-ink-500">
        Hệ thống đang ở giai đoạn pilot. Mọi đóng góp về chuyên môn xin gửi về{' '}
        <a className="underline hover:text-herb-700" href="mailto:hello@dongy.local">
          hello@dongy.local
        </a>
        .
      </footer>
    </main>
  );
}

function Card({ href, title, body }: { href: string; title: string; body: string }) {
  return (
    <Link
      href={href}
      className="block rounded-xl border border-ink-700/15 bg-white p-6 transition-shadow hover:shadow-md"
    >
      <h2 className="font-serif text-xl text-ink-900">{title}</h2>
      <p className="mt-2 text-sm text-ink-700">{body}</p>
      <span className="mt-4 inline-block text-sm font-medium text-herb-700">
        Vào trang →
      </span>
    </Link>
  );
}
