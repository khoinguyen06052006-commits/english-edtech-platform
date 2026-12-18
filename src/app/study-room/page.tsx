import { redirect } from 'next/navigation';
import { loadStudyRoomData } from '@/infrastructure/queries/study-room.queries';
import { FocusStudyRoomClient } from '@/presentation/components/features/study-room/FocusStudyRoomClient';

export const dynamic = 'force-dynamic';

export default async function StudyRoomPage() {
  const data = await loadStudyRoomData();
  if (!data) {
    redirect('/login?redirectTo=%2Fstudy-room');
  }

  return <FocusStudyRoomClient initialData={data} />;
}
