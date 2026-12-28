import { ReadingSkeleton } from '@/presentation/components/shared/StudySkeleton';

export default function PartyQuizLoading() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <ReadingSkeleton />
    </div>
  );
}
