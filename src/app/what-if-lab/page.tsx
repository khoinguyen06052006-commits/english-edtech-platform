import { redirect } from 'next/navigation';
import { getCachedAuthUser } from '@/infrastructure/queries/session.queries';
import { WhatIfLabClient } from '@/presentation/components/features/grammar/WhatIfLabClient';

export const dynamic = 'force-dynamic';

export default async function WhatIfLabPage() {
  const user = await getCachedAuthUser();
  if (!user) {
    redirect('/login?redirectTo=%2Fwhat-if-lab');
  }

  return <WhatIfLabClient />;
}
