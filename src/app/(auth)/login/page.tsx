import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { AuthForm } from '@/presentation/components/features/auth/AuthForm';
import { sanitizeInternalRedirectPath } from '@/shared/utils/auth-redirect';

export default function LoginPage({
  searchParams,
}: {
  searchParams: { redirectTo?: string; next?: string; error?: string };
}) {
  const rawRedirect = searchParams.redirectTo ?? searchParams.next;
  const redirectTo = sanitizeInternalRedirectPath(rawRedirect, '/');
  const showRedirectNotice = Boolean(rawRedirect && redirectTo !== '/');

  const initialError =
    searchParams.error === 'auth_callback_failed'
      ? 'Xác thực OAuth không thành công. Vui lòng thử lại.'
      : null;

  return (
    <AuthForm
      mode="login"
      redirectTo={redirectTo}
      showRedirectNotice={showRedirectNotice}
      initialError={initialError}
      supabaseConfigured={isSupabaseConfigured()}
    />
  );
}
