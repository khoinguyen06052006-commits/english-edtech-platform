import { redirect } from 'next/navigation';
import { loadMyReaderData } from '@/infrastructure/queries/my-reader.queries';
import { MyReaderClient } from '@/presentation/components/features/reading/MyReaderClient';

export const dynamic = 'force-dynamic';

export default async function MyReaderPage() {
  const data = await loadMyReaderData();
  if (!data) {
    redirect('/login?redirectTo=%2Fmy-reader');
  }

  return <MyReaderClient initialData={data} />;
}
