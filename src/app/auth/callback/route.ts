import type { EmailOtpType } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { createSupabaseServerClient } from '@/infrastructure/supabase/server';
import { sanitizeInternalRedirectPath } from '@/shared/utils/auth-redirect';

const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  'signup',
  'invite',
  'magiclink',
  'recovery',
  'email_change',
  'email',
]);

function buildFinalRedirectResponse(
  request: Request,
  origin: string,
  safeRedirectTo: string
) {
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

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const rawType = searchParams.get('type');
  const rawRedirect =
    searchParams.get('redirectTo') ?? searchParams.get('next') ?? '/';

  const safeRedirectTo = sanitizeInternalRedirectPath(rawRedirect, '/');

  if (isSupabaseConfigured()) {
    const supabase = createSupabaseServerClient();

    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return buildFinalRedirectResponse(request, origin, safeRedirectTo);
      }
    } else if (
      tokenHash &&
      rawType &&
      ALLOWED_OTP_TYPES.has(rawType as EmailOtpType)
    ) {
      const { error } = await supabase.auth.verifyOtp({
        type: rawType as EmailOtpType,
        token_hash: tokenHash,
      });
      if (!error) {
        return buildFinalRedirectResponse(request, origin, safeRedirectTo);
      }
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
