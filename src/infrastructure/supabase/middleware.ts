import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { sanitizeInternalRedirectPath } from '@/shared/utils/auth-redirect';
import { Database } from './database.types';

const PROTECTED_PREFIXES = [
  '/dashboard',
  '/flashcards',
  '/mindmap',
  '/decks',
  '/reading',
  '/grammar',
  '/quiz',
  '/quizzes',
  '/mistakes',
  '/review-mistakes',
  '/profile',
  '/games',
  '/placement-test',
  '/speaking',
  '/journal',
  '/my-reader',
  '/study-room',
  '/roleplay',
  '/ipa-lab',
  '/numbers-lab',
  '/drills',
  '/mock-exams',
  '/galaxy',
  '/shadow-cinema',
  '/beat-lab',
  '/syntax-lab',
  '/linter',
  '/mystery',
  '/games/word-rain',
  '/games/crossword',
  '/palace',
  '/connected-speech',
  '/duel',
  '/timebox',
  '/subtext-lab',
  '/punctuation-lab',
  '/register-dj',
  '/chat-stories',
  '/games/idiom-puns',
  '/roots',
  '/headlines',
  '/games/trivia',
  '/phrasal-reactor',
  '/modifier-oops',
  '/preposition-compass',
  '/pa-simulator',
  '/realia-lab',
  '/tense-map',
  '/games/grammar-auction',
  '/quest-story',
  '/noun-lab',
];

const AUTH_PAGES = ['/login', '/register'];

function matchesPrefix(pathname: string, prefixes: string[]): boolean {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function isProtectedRoute(pathname: string): boolean {
  // Explicitly allow /, /login, /register, /auth/callback, and /api/** (API routes enforce 401 JSON directly)
  if (
    pathname === '/' ||
    matchesPrefix(pathname, AUTH_PAGES) ||
    pathname === '/auth/callback' ||
    pathname.startsWith('/auth/callback/') ||
    pathname.startsWith('/api/')
  ) {
    return false;
  }

  return matchesPrefix(pathname, PROTECTED_PREFIXES);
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

  // Already logged-in user visiting /login or /register -> redirect cleanly to safe target (or /)
  if (user && matchesPrefix(pathname, AUTH_PAGES)) {
    const rawTarget =
      searchParams.get('redirectTo') ?? searchParams.get('next') ?? '/';
    const safeTarget = sanitizeInternalRedirectPath(rawTarget, '/');
    const finalTarget = matchesPrefix(safeTarget, AUTH_PAGES) ? '/' : safeTarget;
    return NextResponse.redirect(new URL(finalTarget, request.url));
  }

  return supabaseResponse;
}
