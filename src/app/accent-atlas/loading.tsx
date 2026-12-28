import { ReadingSkeleton } from '@/presentation/components/shared/StudySkeleton';

export default function AccentAtlasLoading() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <ReadingSkeleton />
    </div>
  );
}
