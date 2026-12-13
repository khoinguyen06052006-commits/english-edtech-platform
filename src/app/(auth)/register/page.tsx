import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { AuthForm } from '@/presentation/components/features/auth/AuthForm';

export default function RegisterPage({
  searchParams,
}: {
  searchParams: { next?: string };
}) {
  return (
    <AuthForm
      mode="register"
      nextPath={searchParams.next ?? '/dashboard'}
      supabaseConfigured={isSupabaseConfigured()}
    />
  );
}
