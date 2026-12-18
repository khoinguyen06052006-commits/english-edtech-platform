import { redirect } from 'next/navigation';
import { loadJournalWorkspaceData } from '@/infrastructure/queries/journal.queries';
import { WritingJournalClient } from '@/presentation/components/features/journal/WritingJournalClient';

export const dynamic = 'force-dynamic';

export default async function WritingJournalPage() {
  const data = await loadJournalWorkspaceData();

  if (!data) {
    redirect('/login?redirectTo=%2Fjournal');
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <WritingJournalClient
        userId={data.userId}
        userDisplayName={data.userDisplayName}
        userLevel={data.userLevel}
        todayIso={data.todayIso}
        sm2TargetPool={data.sm2TargetPool}
        initialEntries={data.initialEntries}
        dbAvailable={data.dbAvailable}
        currentSnapshotStats={data.currentSnapshotStats}
        initialTimeCapsules={data.initialTimeCapsules}
        timeCapsulesDbAvailable={data.timeCapsulesDbAvailable}
      />
    </div>
  );
}
