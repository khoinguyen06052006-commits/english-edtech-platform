import { redirect } from 'next/navigation';
import { getCachedAuthUser } from '@/infrastructure/queries/session.queries';
import { EmailClinicClient } from '@/presentation/components/features/writing/EmailClinicClient';

export const dynamic = 'force-dynamic';

export default async function EmailClinicPage() {
  const user = await getCachedAuthUser();
  if (!user) {
    redirect('/login?redirectTo=%2Femail-clinic');
  }

  return <EmailClinicClient />;
}
