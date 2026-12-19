import { NextResponse, type NextRequest } from 'next/server';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import {
  buildLoginRedirectUrl,
  isProtectedRoute,
  updateSession,
} from '@/infrastructure/supabase/middleware';

export async function middleware(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    if (isProtectedRoute(request.nextUrl.pathname)) {
      return NextResponse.redirect(buildLoginRedirectUrl(request));
    }
    return NextResponse.next();
  }

  return updateSession(request);
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon\\.ico|manifest\\.webmanifest|sw\\.js|icons/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff|woff2|ttf)$).*)',
  ],
};
