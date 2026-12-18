import { redirect } from 'next/navigation';
import { loadPlacementTestData } from '@/infrastructure/queries/placement.queries';
import { PlacementTestClient } from '@/presentation/components/features/placement/PlacementTestClient';

export const dynamic = 'force-dynamic';

export default async function PlacementTestPage() {
  const data = await loadPlacementTestData();

  if (!data) {
    redirect('/login?redirectTo=%2Fplacement-test');
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <PlacementTestClient
        userId={data.userId}
        userDisplayName={data.userDisplayName}
        questionBank={data.questionBank}
        sourceSummary={data.sourceSummary}
      />
    </div>
  );
}
