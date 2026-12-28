import { ReadingSkeleton } from '@/presentation/components/shared/StudySkeleton';

export default function InterviewSimLoading() {
  return (
    <div className="mx-auto w-full max-w-7xl py-4">
      <ReadingSkeleton />
    </div>
  );
}
