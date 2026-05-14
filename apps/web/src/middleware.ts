import { NextResponse, type NextRequest } from 'next/server';

const PROTECTED = ['/clinic', '/admin', '/supplier'];

export function middleware(req: NextRequest): NextResponse {
  const { pathname } = req.nextUrl;

  if (PROTECTED.some((p) => pathname === p || pathname.startsWith(p + '/'))) {
    const hasSession =
      req.cookies.has('authjs.session-token') ||
      req.cookies.has('__Secure-authjs.session-token');
    if (!hasSession) {
      const signIn = req.nextUrl.clone();
      signIn.pathname = '/auth/sign-in';
      signIn.searchParams.set('from', pathname);
      return NextResponse.redirect(signIn);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/clinic/:path*', '/admin/:path*', '/supplier/:path*'],
};
