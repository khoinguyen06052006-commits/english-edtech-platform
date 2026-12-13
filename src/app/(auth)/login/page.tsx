import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { AuthForm } from '@/presentation/components/features/auth/AuthForm';

export default function LoginPage({
  searchParams,
}: {
  searchParams: { next?: string; error?: string };
}) {
  const initialError =
    searchParams.error === 'auth_callback_failed'
      ? 'Xác thực OAuth không thành công. Vui lòng thử lại.'
      : null;

  return (
    <AuthForm
      mode="login"
      nextPath={searchParams.next ?? '/dashboard'}
      initialError={initialError}
      supabaseConfigured={isSupabaseConfigured()}
    />
  );
}
