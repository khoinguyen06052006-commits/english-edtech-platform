import { redirect } from 'next/navigation';
import { fetchReadingPassageBySlug } from '@/infrastructure/queries/reading.queries';
import { InteractiveReader } from '@/presentation/components/features/reading/InteractiveReader';

export const dynamic = 'force-dynamic';

export default async function ReadingDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const detail = await fetchReadingPassageBySlug(params.slug);

  if (!detail.isAuthenticated) {
    redirect(
      `/login?redirectTo=${encodeURIComponent(`/reading/${params.slug}`)}`
    );
  }

  return (
    <InteractiveReader
      initialPassage={detail.passage}
      slug={params.slug}
      initialProgress={detail.progress}
      initialSavedFrontTexts={detail.savedFrontTexts}
      relatedPassages={detail.relatedPassages}
    />
  );
}
