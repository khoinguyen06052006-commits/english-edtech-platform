import { redirect } from 'next/navigation';
import { fetchReadingPassageBySlug } from '@/infrastructure/queries/reading.queries';
import { InteractiveReader } from '@/presentation/components/features/reading/InteractiveReader';

export const dynamic = 'force-dynamic';

export default async function ReadingDetailPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams?: { mode?: string };
}) {
  const detail = await fetchReadingPassageBySlug(params.slug);

  if (!detail.isAuthenticated) {
    redirect(
      `/login?redirectTo=${encodeURIComponent(`/reading/${params.slug}`)}`
    );
  }

  const initialMode =
    searchParams?.mode === 'dictation' ? 'dictation' : 'read';

  return (
    <InteractiveReader
      initialPassage={detail.passage}
      slug={params.slug}
      initialProgress={detail.progress}
      initialSavedFrontTexts={detail.savedFrontTexts}
      relatedPassages={detail.relatedPassages}
      initialMode={initialMode}
    />
  );
}
