import { NextResponse, type NextRequest } from 'next/server';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import {
  isProtectedRoute,
  updateSession,
} from '@/infrastructure/supabase/middleware';

export async function middleware(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    if (isProtectedRoute(request.nextUrl.pathname)) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = '/login';
      loginUrl.searchParams.set(
        'next',
        `${request.nextUrl.pathname}${request.nextUrl.search}`
      );
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  return updateSession(request);
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
