import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { sanitizeInternalRedirectPath } from '@/shared/utils/auth-redirect';
import { Database } from './database.types';

const AUTH_PAGES = ['/login', '/register'];

const PUBLIC_EXACT_ROUTES = new Set<string>([
  '/',
  '/favicon.ico',
  '/manifest.webmanifest',
  '/sw.js',
  '/robots.txt',
  '/sitemap.xml',
  '/opengraph-image',
  '/twitter-image',
  '/icon',
  '/apple-icon',
]);

const PUBLIC_PREFIXES = [
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/auth/callback',
  '/opengraph-image',
  '/twitter-image',
  '/icon',
  '/apple-icon',
  '/api',
  '/_next',
  '/icons',
];

const STATIC_ASSET_EXT_RE =
  /\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff|woff2|ttf|css|js|map)$/i;

function matchesPrefix(pathname: string, prefixes: string[]): boolean {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

/**
 * Strict Public Allowlist:
 * Only `/`, `/login`, `/register`, `/auth/callback`, `/api/*` (API routes enforce 401 JSON),
 * and static assets are accessible without a valid Supabase session.
 * Every other route (/dashboard, /learn, /practice, /explore, /games, /flashcards, /decks/*,
 * /reading/*, /grammar/*, /quiz/*, /review-mistakes, /mistakes, /profile, and all Labs)
 * automatically requires authentication.
 */
export function isPublicAllowedRoute(pathname: string): boolean {
  if (PUBLIC_EXACT_ROUTES.has(pathname)) return true;
  if (matchesPrefix(pathname, PUBLIC_PREFIXES)) return true;
  if (STATIC_ASSET_EXT_RE.test(pathname)) return true;
  return false;
}

export function isProtectedRoute(pathname: string): boolean {
  return !isPublicAllowedRoute(pathname);
}

export function buildLoginRedirectUrl(request: NextRequest): URL {
  const loginUrl = request.nextUrl.clone();
  const originalTarget = sanitizeInternalRedirectPath(
    `${request.nextUrl.pathname}${request.nextUrl.search}`,
    '/'
  );
  loginUrl.pathname = '/login';
  loginUrl.search = '';
  if (originalTarget !== '/') {
    loginUrl.searchParams.set('redirectTo', originalTarget);
  }
  return loginUrl;
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(
          cookiesToSet: Array<{
            name: string;
            value: string;
            options: CookieOptions;
          }>
        ) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname, searchParams } = request.nextUrl;

  if (!user && isProtectedRoute(pathname)) {
    return NextResponse.redirect(buildLoginRedirectUrl(request));
  }

  // Already logged-in user visiting /login or /register -> redirect cleanly to safe target (or /dashboard)
  if (user && matchesPrefix(pathname, AUTH_PAGES)) {
    const rawTarget =
      searchParams.get('redirectTo') ?? searchParams.get('next') ?? '/';
    const safeTarget = sanitizeInternalRedirectPath(rawTarget, '/');
    const finalTarget = matchesPrefix(safeTarget, AUTH_PAGES) ? '/' : safeTarget;
    return NextResponse.redirect(new URL(finalTarget, request.url));
  }

  return supabaseResponse;
}
