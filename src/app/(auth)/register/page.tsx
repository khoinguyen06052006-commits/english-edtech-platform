import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { AuthForm } from '@/presentation/components/features/auth/AuthForm';
import { sanitizeInternalRedirectPath } from '@/shared/utils/auth-redirect';

export default function RegisterPage({
  searchParams,
}: {
  searchParams: { redirectTo?: string; next?: string };
}) {
  const rawRedirect = searchParams.redirectTo ?? searchParams.next;
  const redirectTo = sanitizeInternalRedirectPath(rawRedirect, '/');
  const showRedirectNotice = Boolean(rawRedirect && redirectTo !== '/');

  return (
    <AuthForm
      mode="register"
      redirectTo={redirectTo}
      showRedirectNotice={showRedirectNotice}
      supabaseConfigured={isSupabaseConfigured()}
    />
  );
}
