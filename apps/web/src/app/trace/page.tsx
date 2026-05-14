export default function TraceIndexPage() {
  return (
    <main className="mx-auto max-w-xl px-5 py-12">
      <h1 className="font-serif text-3xl text-ink-900">Truy xuất bằng mã QR</h1>
      <p className="mt-3 text-ink-700">
        Mỗi bao thuốc / lô dược liệu được phát hành trên hệ thống đều có một mã
        QR. Quét mã bằng camera điện thoại — không cần cài thêm ứng dụng — bạn sẽ
        được chuyển đến trang xem nguồn gốc, phiếu xét nghiệm và chữ ký xác thực
        của lô.
      </p>
      <p className="mt-3 text-ink-700">
        Nếu bạn đã có mã (ví dụ: <span className="font-mono">qr_vn_hg_25_0001</span>),
        có thể truy cập trực tiếp tại đường dẫn:
      </p>
      <code className="mt-2 block rounded bg-ink-700/5 p-3 font-mono text-sm">
        /trace/&lt;qrId&gt;
      </code>
    </main>
  );
}
