import { NextResponse } from 'next/server';
import { buildPublicUrl } from '@/lib/url';

const PROTECTED_PREFIXES = [
  '/dashboard',
  '/rules',
  '/scheduler',
  '/inbox',
  '/accounts',
  '/logs',
  '/settings',
  '/profile'
];

export function proxy(request) {
  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (!isProtected) {
    return NextResponse.next();
  }

  const sessionCookie = request.cookies.get('chronovyr_session')?.value;
  if (!sessionCookie || !sessionCookie.includes('.')) {
    const loginUrl = buildPublicUrl('/login', request);
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/rules/:path*',
    '/scheduler/:path*',
    '/inbox/:path*',
    '/accounts/:path*',
    '/logs/:path*',
    '/settings/:path*',
    '/profile/:path*'
  ]
};
