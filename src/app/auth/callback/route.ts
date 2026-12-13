import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { createSupabaseServerClient } from '@/infrastructure/supabase/server';
import { sanitizeInternalRedirectPath } from '@/shared/utils/auth-redirect';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const rawRedirect =
    searchParams.get('redirectTo') ?? searchParams.get('next') ?? '/';

  const safeRedirectTo = sanitizeInternalRedirectPath(rawRedirect, '/');

  if (code && isSupabaseConfigured()) {
    const supabase = createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      const forwardedHost = request.headers.get('x-forwarded-host');
      const isLocalEnv = process.env.NODE_ENV === 'development';

      if (isLocalEnv) {
        return NextResponse.redirect(`${origin}${safeRedirectTo}`);
      }
      if (forwardedHost) {
        return NextResponse.redirect(`https://${forwardedHost}${safeRedirectTo}`);
      }
      return NextResponse.redirect(`${origin}${safeRedirectTo}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
