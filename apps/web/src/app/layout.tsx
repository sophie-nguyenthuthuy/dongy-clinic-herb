import type { Metadata, Viewport } from 'next';

import '@/styles/globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Đông Y · Phòng khám & Dược liệu',
    template: '%s · Đông Y',
  },
  description:
    'Hệ thống quản lý phòng khám đông y và sàn dược liệu truy xuất nguồn gốc bằng mã QR.',
  applicationName: 'Đông Y',
};

export const viewport: Viewport = {
  themeColor: '#3b6230',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
