import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { ResetPasswordForm } from '@/presentation/components/features/auth/ResetPasswordForm';

export default function ResetPasswordPage() {
  return <ResetPasswordForm supabaseConfigured={isSupabaseConfigured()} />;
}
