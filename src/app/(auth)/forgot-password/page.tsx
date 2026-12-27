import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { ForgotPasswordForm } from '@/presentation/components/features/auth/ForgotPasswordForm';

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm supabaseConfigured={isSupabaseConfigured()} />;
}
