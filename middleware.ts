/**
 * Root middleware.
 *
 * Runs on every matched request to:
 *   1. Refresh the Supabase session cookie (so signed-in users stay signed in)
 *   2. Protect /dashboard/* — unauthenticated visitors are sent to /login
 *   3. Bounce already-signed-in users away from /login and /signup
 *
 * The matcher at the bottom excludes static assets, _next internals, and the
 * favicon so the middleware doesn't run for every CSS/JS/image request.
 */

import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

const PROTECTED_PREFIXES = ['/dashboard', '/agency', '/onboarding'];
const AUTH_ROUTES = ['/login', '/signup', '/forgot-password'];

export async function middleware(request: NextRequest) {
  const { response, user } = await updateSession(request);
  const { pathname } = request.nextUrl;

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
  const isAuthRoute = AUTH_ROUTES.includes(pathname);

  // Block unauthenticated access to protected routes — keep the original
  // destination as `?redirect=` so we can bounce them back after login.
  if (!user && isProtected) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/login';
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Signed-in users hitting /login etc. should land on the dashboard instead.
  if (user && isAuthRoute) {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = '/dashboard';
    dashboardUrl.search = '';
    return NextResponse.redirect(dashboardUrl);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, robots.txt, sitemap.xml (metadata files)
     * - api/webhooks (third-party callbacks — Stripe etc. must NOT redirect)
     * - any path containing a "." (static asset like image, font, etc.)
     */
    '/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|api/webhooks|.*\\..*).*)',
  ],
};
